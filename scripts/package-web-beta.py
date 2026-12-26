#!/usr/bin/env python3
"""Package only tracked public web assets; assert parity with the Android shell.

No hosting, network, credentials, data from local storage, or signing operations.
"""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
from urllib.parse import urlsplit
import zipfile

ROOT_SUFFIXES = {".html", ".css", ".js", ".mjs", ".webmanifest", ".svg"}
CLIENT_FILES = {
    "privacy/progress-backup.mjs", "privacy/quran-progress.mjs",
    "privacy/quran-backup-ui.mjs", "vendor/supabase/supabase.mjs",
    *("community/" + name for name in (
        "feed-client.mjs", "feed-view.mjs", "contract.mjs", "video-link.mjs",
        "video-mount-controller.mjs", "video-player.mjs", "video-frame.mjs",
        "meta-reader-frame.mjs", "video-services.mjs",
        "video-resolution-client.mjs", "meta-render-client.mjs",
    )),
}
# Exact runtime used by Android, plus the bundled license notices.
TILAWA_V251_SHARED = {
    "vendor/tilawa/v251/tilawa.mjs",
    "vendor/tilawa/v251/tilawa.mjs.LEGAL.txt",
    "vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.mjs",
    "vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.wasm",
    "vendor/tilawa/v251/assets/models/tilawa-v3-lite-c16-l256-int8/1/model.onnx",
    "vendor/tilawa/v251/assets/models/tilawa-v5-word-microscope-int8/1/model.onnx",
    "vendor/tilawa/v251/assets/reference/ref-v3.json",
}
WEB_REQUIRED = {
    "index.html", "vision.html", "manifest.webmanifest", "service-worker.js",
    "recitation-core.mjs", "noor-opening.webp", "privacy-policy.html",
    "terms-of-use.html", "vendor/supabase/supabase.mjs",
    "vendor/tilawa/tilawa.mjs", "vendor/tilawa/runtime/ort-wasm-simd-threaded.jsep.mjs",
    "vendor/tilawa/runtime/ort-wasm-simd-threaded.jsep.wasm",
    "tilawa-assets/NPL-1.2.txt",
} | TILAWA_V251_SHARED


def run_git(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args])


def tracked(repo, commit):
    files = {}
    for item in run_git(repo, "ls-tree", "-r", "-z", "--full-tree", commit).split(b"\0"):
        if not item:
            continue
        meta, name = item.split(b"\t", 1)
        mode, kind, oid = meta.decode("ascii").split()
        path = name.decode("utf-8")
        files[path] = (mode, kind, oid)
    return files


def shared_path(path):
    p = PurePosixPath(path)
    return (
        (len(p.parts) == 1 and (p.suffix in ROOT_SUFFIXES or path == "noor-opening.webp"))
        or path in CLIENT_FILES
        or path in TILAWA_V251_SHARED
        or path.startswith("vendor/tilawa/v251/licenses/")
        or (len(p.parts) == 2 and p.parts[0] == "data" and p.suffix == ".json")
    )


def public_web_path(path):
    return (
        shared_path(path)
        or path in {"README.md", "ADHAN-CREDITS.md", "tilawa-assets/NPL-1.2.txt"}
        or path.startswith(("vendor/supabase/", "vendor/tilawa/"))
    )


def local_asset(value):
    parsed = urlsplit(value)
    if parsed.scheme or parsed.netloc or not parsed.path.startswith("./"):
        raise ValueError(f"Unexpected shell URL: {value}")
    path = parsed.path[2:] or "index.html"
    if any(part in {"", ".", ".."} for part in path.split("/")):
        raise ValueError(f"Unexpected shell path: {value}")
    return path


def declared_assets(text):
    resources = set()
    for pattern in (
        r"const SHELL\s*=\s*\[([\s\S]*?)\];",
        r"const TILAWA_RUNTIME_URLS\s*=\s*new Set\(\[([\s\S]*?)\]\.map",
    ):
        match = re.search(pattern, text)
        if not match:
            raise ValueError("Missing service-worker resource list")
        values = re.findall(r"""['"](\./[^'"]*)['"]""", match.group(1))
        if not values:
            raise ValueError("Empty service-worker resource list")
        resources.update(local_asset(value) for value in values)
    return resources


def digest(data):
    return hashlib.sha256(data).hexdigest()


def source(repo):
    commit = run_git(repo, "rev-parse", "HEAD").decode("ascii").strip()
    if not re.fullmatch(r"[a-f0-9]{40}", commit):
        raise ValueError("Unrecognized commit")
    all_files = tracked(repo, commit)
    paths = sorted(path for path in all_files if public_web_path(path))
    for path in paths:
        mode, kind, _ = all_files[path]
        if mode not in {"100644", "100755"} or kind != "blob":
            raise ValueError(f"Unexpected source entry type: {path}")
    missing = WEB_REQUIRED - set(paths)
    if missing:
        raise ValueError("Missing required files: " + ", ".join(sorted(missing)))
    core = run_git(repo, "show", f"{commit}:recitation-core.mjs").decode("utf-8")
    worker = run_git(repo, "show", f"{commit}:service-worker.js").decode("utf-8")
    version = re.search(r"RECITATION_BUILD='(V\d+)'", core)
    cache = re.search(r"const CACHE = '(deen-one-shell-(v\d+)(?:-r\d+)?)';", worker)
    if not version or not cache or version.group(1).lower() != cache.group(2):
        raise ValueError("Recitation build and web cache revision disagree")
    missing = declared_assets(worker) - set(paths)
    if missing:
        raise ValueError("Missing service-worker assets: " + ", ".join(sorted(missing)))
    return commit, version.group(1), paths


def package(repo, output):
    commit, version, paths = source(repo)
    worker = run_git(repo, "show", f"{commit}:service-worker.js").decode("utf-8")
    cache_name = re.search(r"const CACHE = '(deen-one-shell-v\d+(?:-r\d+)?)';", worker).group(1)
    output = Path(output).resolve()
    if output.exists():
        raise ValueError("Refusing to overwrite an existing archive")
    output.parent.mkdir(parents=True, exist_ok=True)
    try:
        # git archive reads the commit, never untracked/modified working-tree files.
        run_git(repo, "archive", "--format=zip", f"--output={output}", commit, "--", *paths)
        with zipfile.ZipFile(output, "a", compression=zipfile.ZIP_DEFLATED) as archive:
            files = [entry.filename for entry in archive.infolist() if not entry.is_dir()]
            if sorted(files) != paths:
                raise ValueError("Archive inventory differs from the committed allowlist")
            hashes = {}
            for path in paths:
                with archive.open(path) as item:
                    hashes[path] = hashlib.file_digest(item, "sha256").hexdigest()
            manifest = {
                "version": version, "commit": commit, "entry": "index.html",
                "cache": cache_name,
                "sharedAndroidFiles": sum(shared_path(path) for path in paths),
                "files": hashes,
                "validation": "Static package only; not a hosted or physical-device validation",
            }
            archive.writestr("source-provenance.json", json.dumps(manifest, indent=2) + "\n")
            archive.writestr("SHA256SUMS", "".join(f"{sha}  {path}\n" for path, sha in hashes.items()))
        with zipfile.ZipFile(output) as archive:
            if archive.testzip() is not None:
                raise ValueError("ZIP integrity check failed")
    except Exception:
        output.unlink(missing_ok=True)
        raise
    print(json.dumps({"version": version, "commit": commit, "files": len(paths), "sharedAndroidFiles": manifest["sharedAndroidFiles"]}))
    return manifest


def verify_apk(repo, apk):
    commit, version, paths = source(repo)
    expected = {path for path in paths if shared_path(path)}
    prefix = "assets/web/"
    with zipfile.ZipFile(apk) as archive:
        actual = [entry.filename[len(prefix):] for entry in archive.infolist()
                  if not entry.is_dir() and entry.filename.startswith(prefix)]
        if len(actual) != len(set(actual)) or set(actual) != expected:
            raise ValueError("Android web inventory mismatch: missing=" +
                             repr(sorted(expected - set(actual))) +
                             " extra=" + repr(sorted(set(actual) - expected)))
        for path in sorted(expected):
            if digest(archive.read(prefix + path)) != digest(run_git(repo, "show", f"{commit}:{path}")):
                raise ValueError(f"Android web content mismatch: {path}")
    print(json.dumps({"version": version, "commit": commit, "verifiedAndroidFiles": len(expected)}))
    return len(expected)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path(__file__).resolve().parent.parent)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--output", type=Path)
    action.add_argument("--verify-apk", type=Path)
    args = parser.parse_args()
    if args.output is not None:
        package(args.repo, args.output)
    else:
        verify_apk(args.repo, args.verify_apk)


if __name__ == "__main__":
    main()
