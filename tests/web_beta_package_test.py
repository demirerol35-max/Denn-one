import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
import zipfile

spec = importlib.util.spec_from_file_location("web_beta", Path(__file__).resolve().parents[1] / "scripts/package-web-beta.py")
web = importlib.util.module_from_spec(spec)
spec.loader.exec_module(web)


class WebBetaPackageTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.repo = self.root / "source"
        self.repo.mkdir()
        self.git("init", "-q")
        self.git("config", "user.email", "test@example.invalid")
        self.git("config", "user.name", "Package fixture")
        for path in web.WEB_REQUIRED:
            self.write(path, "fixture " + path)
        self.write("recitation-core.mjs", "export const RECITATION_BUILD='V304';")
        self.write("service-worker.js", """
const CACHE = 'deen-one-shell-v304';
const SHELL = ['./', './vision.html', './data/a.json', './account.js?v=2'];
const TILAWA_RUNTIME_URLS = new Set(['./vendor/tilawa/tilawa.mjs'].map(x=>x));
""")
        self.write("data/a.json", "{}")
        self.write("account.js", "export {}")
        self.write("community/feed-client.mjs", "export {}")
        self.write("community/server/private.js", "must not appear")
        self.write("privacy/private.test.mjs", "must not appear")
        self.write("tests/recording.wav", "must not appear")
        self.write("tilawa-assets/obsolete.onnx", "must not appear")
        self.write("vendor/tilawa/licenses/NOTICE", "preserve notice")
        self.write(".env", "must not appear")
        self.commit()

    def git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.repo), *args])

    def write(self, path, text):
        p = self.repo / path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text)

    def commit(self):
        self.git("add", ".")
        self.git("commit", "-qm", "fixture")

    def build_apk(self, path, mutate=None):
        commit, _, paths = web.source(self.repo)
        with zipfile.ZipFile(path, "w") as archive:
            for name in paths:
                if web.shared_path(name):
                    data = self.git("show", f"{commit}:{name}")
                    archive.writestr("assets/web/" + name, b"wrong" if name == mutate else data)
            archive.writestr("AndroidManifest.xml", b"fixture")

    def test_exact_commit_archive_and_exclusions(self):
        self.write("vision.html", "dirty working tree")
        target = self.root / "web.zip"
        manifest = web.package(self.repo, target)
        with zipfile.ZipFile(target) as archive:
            self.assertEqual(archive.read("vision.html"), b"fixture vision.html")
            for excluded in [".env", "community/server/private.js", "privacy/private.test.mjs", "tests/recording.wav", "tilawa-assets/obsolete.onnx"]:
                self.assertNotIn(excluded, archive.namelist())
            self.assertIn("vendor/tilawa/licenses/NOTICE", archive.namelist())
            embedded = json.loads(archive.read("source-provenance.json"))
            self.assertEqual(embedded, manifest)
            self.assertEqual(embedded["commit"], self.git("rev-parse", "HEAD").decode().strip())
            self.assertEqual(embedded["version"], "V304")
            for path, sha in embedded["files"].items():
                self.assertEqual(hashlib.sha256(archive.read(path)).hexdigest(), sha)
        with self.assertRaisesRegex(ValueError, "overwrite"):
            web.package(self.repo, target)

    def test_storage_generation_is_recorded_without_changing_public_build(self):
        worker = self.repo / "service-worker.js"
        worker.write_text(worker.read_text().replace("deen-one-shell-v304", "deen-one-shell-v304-r2"))
        self.commit()
        manifest = web.package(self.repo, self.root / "web-r2.zip")
        self.assertEqual(manifest["version"], "V304")
        self.assertEqual(manifest["cache"], "deen-one-shell-v304-r2")
        self.build_apk(self.root / "good.apk")
        self.assertGreater(web.verify_apk(self.repo, self.root / "good.apk"), 0)

    def test_apk_exact_common_assets_and_detect_mismatch(self):
        apk = self.root / "good.apk"
        self.build_apk(apk)
        self.assertGreater(web.verify_apk(self.repo, apk), 0)
        # All active model/runtime files must be part of the shared inventory.
        self.assertTrue(all(web.shared_path(path) for path in web.TILAWA_V251_SHARED))
        active_model = "vendor/tilawa/v251/assets/models/tilawa-v5-word-microscope-int8/1/model.onnx"
        corrupted = self.root / "bad-model.apk"
        self.build_apk(corrupted, active_model)
        with self.assertRaisesRegex(ValueError, "content mismatch"):
            web.verify_apk(self.repo, corrupted)
        self.assertFalse(web.shared_path("vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.asyncify.wasm"))
        self.assertTrue(web.shared_path("vendor/tilawa/v251/licenses/node_modules/@tilawa/core/LICENSE"))
        broken = self.root / "bad.apk"
        self.build_apk(broken, "vision.html")
        with self.assertRaisesRegex(ValueError, "content mismatch"):
            web.verify_apk(self.repo, broken)

    def test_missing_asset_revision_and_symlink_are_rejected(self):
        (self.repo / "data/a.json").unlink()
        self.commit()
        with self.assertRaisesRegex(ValueError, "Missing service-worker assets"):
            web.source(self.repo)
        self.write("data/a.json", "{}")
        self.write("recitation-core.mjs", "export const RECITATION_BUILD='V305';")
        self.commit()
        with self.assertRaisesRegex(ValueError, "revision disagree"):
            web.source(self.repo)
        self.write("recitation-core.mjs", "export const RECITATION_BUILD='V304';")
        (self.repo / "unsafe.js").symlink_to("/etc/hosts")
        self.commit()
        with self.assertRaisesRegex(ValueError, "entry type"):
            web.source(self.repo)


if __name__ == "__main__":
    unittest.main()
