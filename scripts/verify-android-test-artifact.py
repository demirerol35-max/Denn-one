#!/usr/bin/env python3
"""Gate a downloaded CI test-APK artifact; no keys, network or signing.

Checks provenance and bytes against independent expected commit, workflow,
version and prior certificate supplied by the caller. The CI job, not this
metadata checker, performs the Android cryptographic signature verification.
"""
import argparse
import hashlib
import io
import json
import re
import sys
import zipfile
from pathlib import Path

BRANCH = "review/duas-audio-v86"
RUN_PREFIX = "https://github.com/demirerol35-max/Denn-one/actions/runs/"
FILES = {"app-debug.apk", "build-info.txt", "apk-signature.txt", "validation.json", "SHA256SUMS"}
CHECKS = {"Android unit tests", "Android lint", "Android API 35 and 36 instrumentation"}
MAX_APK = 128 * 1024 * 1024
MAX_METADATA = 64 * 1024

class VerificationError(ValueError):
    pass

def require(condition, reason):
    if not condition:
        raise VerificationError(reason)

def read_pairs(text):
    pairs = {}
    for line in text.splitlines():
        if ": " not in line:
            continue
        key, value = line.split(": ", 1)
        require(key not in pairs, "duplicate build metadata")
        pairs[key] = value
    return pairs

def unique_json(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "duplicate validation manifest field")
        result[key] = value
    return result

def verify(archive, *, commit, run, version_code, previous_version_code, certificate):
    require(re.fullmatch(r"[0-9a-f]{40}", commit) is not None, "invalid expected commit")
    require(re.fullmatch(r"[0-9a-f]{64}", certificate) is not None, "invalid expected certificate")
    require(type(run) is int and run > 0, "invalid workflow run")
    require(type(version_code) is int and type(previous_version_code) is int
            and 1000000 < version_code <= 2100000000
            and 0 <= previous_version_code <= version_code, "version would be a downgrade or is invalid")
    with zipfile.ZipFile(archive) as outer:
        entries = outer.infolist()
        require(len(entries) == len(FILES) and {e.filename for e in entries} == FILES,
                "unexpected or duplicate archive entries")
        for entry in entries:
            limit = MAX_APK if entry.filename == "app-debug.apk" else MAX_METADATA
            require(0 < entry.file_size <= limit and not entry.is_dir(), "unexpected entry size")
        apk = outer.read("app-debug.apk")
        metadata = {name: outer.read(name).decode("utf-8") for name in FILES - {"app-debug.apk"}}
    validation = json.loads(metadata["validation.json"], object_pairs_hook=unique_json)
    require(isinstance(validation, dict), "invalid validation manifest")
    require(validation.get("commit") == commit and validation.get("branch") == BRANCH
            and validation.get("workflow") == RUN_PREFIX + str(run), "source or run mismatch")
    require(type(validation.get("versionCode")) is int and validation["versionCode"] == version_code
            and validation.get("versionName") == f"0.2.0-v3.{version_code - 1000000}",
            "version mismatch")
    require(validation.get("targetSdk") == 36, "unexpected target SDK")
    checks = validation.get("checks")
    require(isinstance(checks, list) and all(isinstance(item, str) for item in checks)
            and CHECKS <= set(checks), "missing Android checks")
    require(validation.get("signingMode") == "persistent-test"
            and validation.get("signingCertificateSha256") == certificate, "signing continuity mismatch")
    info = read_pairs(metadata["build-info.txt"])
    require(info.get("Source commit") == commit and info.get("Branch") == BRANCH
            and info.get("Signing mode") == "persistent-test"
            and info.get("Signing certificate SHA-256") == certificate, "build provenance mismatch")
    fingerprints = re.findall(r"^Signer #[0-9]+ certificate SHA-256 digest:.*$",
                              metadata["apk-signature.txt"], re.M)
    require(fingerprints == [f"Signer #1 certificate SHA-256 digest: {certificate}"],
            "CI signature report mismatch")
    sha = hashlib.sha256(apk).hexdigest()
    require(re.fullmatch(r"([0-9a-f]{64})  app-debug\.apk\n?", metadata["SHA256SUMS"])
            is not None and metadata["SHA256SUMS"].split()[0] == sha, "APK SHA-256 mismatch")
    with zipfile.ZipFile(io.BytesIO(apk)) as package:
        names = package.namelist()
        require(names.count("AndroidManifest.xml") == 1 and names.count("classes.dex") == 1,
                "APK structure mismatch")
    return apk, {
        "commit": commit, "workflowRun": run, "branch": BRANCH,
        "versionCode": version_code, "signingCertificateSha256": certificate,
        "apkSha256": sha, "sizeBytes": len(apk), "ciSignatureReportMatched": True,
        "localCryptographicSignatureVerified": False,
        "physicalDeviceValidated": False,
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--commit", required=True)
    parser.add_argument("--run", required=True, type=int)
    parser.add_argument("--version-code", required=True, type=int)
    parser.add_argument("--previous-version-code", required=True, type=int)
    parser.add_argument("--certificate", required=True)
    parser.add_argument("--output", type=Path, help="write only verified APK, never overwrite")
    args = parser.parse_args()
    try:
        apk, result = verify(args.archive, commit=args.commit, run=args.run,
                             version_code=args.version_code, previous_version_code=args.previous_version_code,
                             certificate=args.certificate)
        if args.output:
            with args.output.open("xb") as file:
                file.write(apk)
        print(json.dumps(result, indent=2))
    except (VerificationError, OSError, UnicodeError, zipfile.BadZipFile, json.JSONDecodeError, RuntimeError) as error:
        print(f"Artifact rejected: {error}", file=sys.stderr)
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
