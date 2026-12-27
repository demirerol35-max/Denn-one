"""Synthetic fixture tests; these contain no signed APK or real certificate."""
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import unittest
import warnings
import zipfile

spec = importlib.util.spec_from_file_location(
    "apk_gate", Path(__file__).resolve().parents[1] / "scripts/verify-android-test-artifact.py"
)
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)
COMMIT = "a" * 40
CERT = "b" * 64
ARGS = dict(commit=COMMIT, run=123, version_code=1000025, previous_version_code=1000024, certificate=CERT)

def archive(**changes):
    with io.BytesIO() as raw:
        with zipfile.ZipFile(raw, "w") as package:
            package.writestr("AndroidManifest.xml", b"fixture")
            package.writestr("classes.dex", b"fixture")
        apk = raw.getvalue()
    validation = dict(commit=COMMIT, branch=gate.BRANCH, workflow=gate.RUN_PREFIX + "123",
                      versionCode=1000025, versionName="0.2.0-v3.25", targetSdk=36,
                      checks=sorted(gate.CHECKS), signingMode="persistent-test",
                      signingCertificateSha256=CERT)
    validation.update(changes.pop("manifest", {}))
    files = {
        "app-debug.apk": apk,
        "validation.json": json.dumps(validation),
        "build-info.txt": f"Source commit: {COMMIT}\nBranch: {gate.BRANCH}\nSigning mode: persistent-test\nSigning certificate SHA-256: {CERT}\n",
        "apk-signature.txt": f"Signer #1 certificate SHA-256 digest: {CERT}\n",
        "SHA256SUMS": f"{hashlib.sha256(apk).hexdigest()}  app-debug.apk\n",
    }
    files.update(changes.pop("files", {}))
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as z:
        for name, value in files.items():
            z.writestr(name, value)
        if changes.pop("duplicate", False):
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", UserWarning)
                z.writestr("validation.json", "{}")
    out.seek(0)
    return out

class ArtifactGateTest(unittest.TestCase):
    def assert_rejected(self, data, **kwargs):
        config = {**ARGS, **kwargs}
        with self.assertRaises((gate.VerificationError, zipfile.BadZipFile, json.JSONDecodeError)):
            gate.verify(data, **config)

    def test_metadata_and_bytes_match_without_claiming_signature_or_device(self):
        apk, receipt = gate.verify(archive(), **ARGS)
        self.assertEqual(receipt["apkSha256"], hashlib.sha256(apk).hexdigest())
        self.assertTrue(receipt["ciSignatureReportMatched"])
        self.assertFalse(receipt["localCryptographicSignatureVerified"])
        self.assertFalse(receipt["physicalDeviceValidated"])

    def test_mismatch_provenance(self):
        for manifest in ({"commit": "f"*40}, {"branch": "main"}, {"workflow": gate.RUN_PREFIX+"124"}):
            self.assert_rejected(archive(manifest=manifest))
        self.assert_rejected(archive(files={"build-info.txt": "Source commit: wrong"}))

    def test_certificate_and_signing_mismatch(self):
        for manifest in ({"signingMode": "fixture"}, {"signingCertificateSha256": "c"*64}):
            self.assert_rejected(archive(manifest=manifest))
        self.assert_rejected(archive(files={"apk-signature.txt": "Signer #1 certificate SHA-256 digest: "+"c"*64}))
        self.assert_rejected(archive(files={"apk-signature.txt":
            f"Signer #1 certificate SHA-256 digest: {CERT}\nSigner #2 certificate SHA-256 digest: invalid\n"}))
        self.assert_rejected(archive(), certificate="c"*64)

    def test_version_and_checks_mismatch(self):
        for manifest in ({"versionCode": "1000025"}, {"versionCode": 1000024},
                         {"versionName": "wrong"}, {"targetSdk": 35}, {"checks": []}):
            self.assert_rejected(archive(manifest=manifest))
        self.assert_rejected(archive(), previous_version_code=1000026)

    def test_altered_payload_or_hash(self):
        self.assert_rejected(archive(files={"app-debug.apk": b"modified"}))
        self.assert_rejected(archive(files={"SHA256SUMS": "0"*64+"  app-debug.apk\n"}))

    def test_unexpected_and_duplicate_entries(self):
        self.assert_rejected(archive(files={"../../escape.apk": b"unexpected"}))
        self.assert_rejected(archive(duplicate=True))

    def test_corrupt_malformed_or_ambiguous_metadata(self):
        self.assert_rejected(io.BytesIO(b"not zip"))
        self.assert_rejected(archive(files={"validation.json": "{"}))
        self.assert_rejected(archive(files={"validation.json": '{"commit":"a","commit":"b"}'}))
        self.assert_rejected(archive(files={"build-info.txt": "Source commit: a\nSource commit: b\n"}))

if __name__ == "__main__":
    unittest.main()
