"""Standard-library tests; fake files/vectors only, no weight or ML import."""
from contextlib import redirect_stdout, redirect_stderr
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "noor-semantic-encode.py"
spec = importlib.util.spec_from_file_location("noor_encoder", SCRIPT)
encoder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(encoder)
MINILM, E5 = encoder.PRESETS
SHA = "a" * 40


def hash_bytes(value):
    return hashlib.sha256(value).hexdigest()


def write_json(path, data):
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    path.write_bytes(raw)
    return hash_bytes(raw)


class EncoderTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / "model"
        self.source.mkdir()
        self.fixture = {
            "config.json": json.dumps({
                "model_type": "bert", "architectures": ["BertModel"],
                "hidden_size": 384, "num_hidden_layers": 12, "num_attention_heads": 12,
                "intermediate_size": 1536, "vocab_size": 250037,
                "max_position_embeddings": 512, "type_vocab_size": 2}).encode(),
            "tokenizer.json": b'{"test":"not a real tokenizer"}',
            "model.safetensors": b"not real weights, only hash-test bytes",
        }
        for name, value in self.fixture.items():
            (self.source / name).write_bytes(value)
        self.manifest = {"version": 1, "modelId": MINILM, "revision": SHA,
                         "license": "Apache-2.0",
                         "files": {name: hash_bytes(value) for name, value in self.fixture.items()}}
        self.manifest_path = self.root / "manifest.json"
        self.manifest_sha = write_json(self.manifest_path, self.manifest)
        self.packet_path = self.root / "inputs.json"
        self.packet = {"version": 1, "items": [
            {"id": "x00001", "text": "Comment réviser ?"},
            {"id": "x00002", "text": "كيف أراجع القرآن؟"},
            {"id": "x00003", "text": "Türkçe çalışalım."}]}
        self.packet["inputSha256"] = write_json(self.packet_path, self.packet)
        write_json(self.packet_path, self.packet)

    def test_node_export_round_trips_python_digest(self):
        response = subprocess.run(["node", str(ROOT / "scripts/run-noor-intent-semantic.mjs"),
                                   "--inputs"], check=True, capture_output=True)
        self.packet_path.write_bytes(response.stdout)
        packet = encoder.load_packet(self.packet_path)
        self.assertEqual(len(packet["items"]), 396)

    def test_python_bundle_imports_into_node_evaluator_without_activation(self):
        exported = subprocess.run(["node", str(ROOT / "scripts/run-noor-intent-semantic.mjs"),
                                   "--inputs"], check=True, capture_output=True)
        self.packet_path.write_bytes(exported.stdout)
        packet = encoder.load_packet(self.packet_path)
        # Identical artificial vectors produce ties and must not extend routing.
        rows = [{"id": item["id"], "vector": [1.0] + [0.0] * 383}
                for item in packet["items"]]
        bundle = encoder.bundle_for(packet, self.manifest, self.manifest_sha, "test-only", rows)
        path = self.root / "vectors.json"
        write_json(path, bundle)
        output = subprocess.run(["node", str(ROOT / "scripts/run-noor-intent-semantic.mjs"),
                                 "--vectors", str(path)], check=True, capture_output=True)
        report = json.loads(output.stdout)
        self.assertEqual(report["evaluation"], 140)
        self.assertEqual(report["semantic"], report["baseline"])
        self.assertFalse(report["eligibleOnCorpus"])
        self.assertFalse(report["activationAllowed"])

    def test_tampered_packet_and_label_fields_rejected(self):
        encoder.load_packet(self.packet_path)
        for change in (
                lambda p: p["items"][0].update(text="Changed text"),
                lambda p: p["items"][0].update(topic="askPlan"),
                lambda p: p["items"][1].update(id="x00001"),
                lambda p: p.update(version=True)):
            altered = json.loads(json.dumps(self.packet))
            change(altered)
            write_json(self.packet_path, altered)
            with self.assertRaises(encoder.Invalid):
                encoder.load_packet(self.packet_path)

    def test_duplicate_json_field_rejected(self):
        with self.assertRaises(encoder.Invalid):
            encoder.json_bytes(b'{"version":1,"version":1}')

    def test_manifest_digest_revision_license_and_file_list(self):
        self.assertEqual(encoder.load_manifest(self.manifest_path, self.manifest_sha), self.manifest)
        with self.assertRaises(encoder.Invalid):
            encoder.load_manifest(self.manifest_path, "0" * 64)
        for change in (
                lambda m: m.update(revision="main"),
                lambda m: m.update(license="unknown"),
                lambda m: m["files"].update({"pytorch_model.bin": "a" * 64}),
                lambda m: m["files"].pop("tokenizer.json")):
            altered = json.loads(json.dumps(self.manifest))
            change(altered)
            altered_sha = write_json(self.manifest_path, altered)
            with self.assertRaises(encoder.Invalid):
                encoder.load_manifest(self.manifest_path, altered_sha)

    def test_stage_copies_only_verified_files_not_executable_extras(self):
        (self.source / "modeling_custom.py").write_text("raise Exception('not executed')")
        target = self.root / "stage"
        target.mkdir()
        encoder.stage_verified(self.source, target, self.manifest)
        self.assertEqual({p.name for p in target.iterdir()}, set(encoder.FILES))
        for name, value in self.fixture.items():
            self.assertEqual((target / name).read_bytes(), value)

    def test_tampered_model_rejected(self):
        (self.source / "model.safetensors").write_bytes(b"tampered")
        target = self.root / "stage"
        target.mkdir()
        with self.assertRaises(encoder.Invalid):
            encoder.stage_verified(self.source, target, self.manifest)

    @unittest.skipUnless(hasattr(os, "symlink"), "symlinks unsupported")
    def test_symlink_model_rejected(self):
        link = self.source / "model.safetensors"
        alternate = self.root / "outside"
        alternate.write_bytes(link.read_bytes())
        link.unlink()
        try:
            link.symlink_to(alternate)
        except OSError:
            self.skipTest("symlinks unavailable")
        target = self.root / "stage"
        target.mkdir()
        with self.assertRaises(encoder.Invalid):
            encoder.stage_verified(self.source, target, self.manifest)

    def test_nonstandard_architecture_rejected_even_with_matching_hash(self):
        path = self.source / "config.json"
        cfg = json.loads(path.read_text())
        cfg["auto_map"] = {"AutoModel": "modeling_custom.Custom"}
        self.manifest["files"]["config.json"] = write_json(path, cfg)
        target = self.root / "stage"
        target.mkdir()
        with self.assertRaises(encoder.Invalid):
            encoder.stage_verified(self.source, target, self.manifest)

    def test_presets_have_same_prefix_for_all_partitions(self):
        mini = list(encoder.batches(self.packet["items"], MINILM, 2))
        e5 = list(encoder.batches(self.packet["items"], E5, 2))
        self.assertEqual([len(x[0]) for x in mini], [2, 1])
        self.assertEqual(mini[0][1][0], "Comment réviser ?")
        self.assertEqual(e5[0][1][0], "query: Comment réviser ?")
        self.assertEqual(e5[0][1][1], "query: كيف أراجع القرآن؟")

    def test_bundle_excludes_text_and_requires_complete_finite_normalized_vectors(self):
        rows = [{"id": item["id"], "vector": [1.0] + [0.0] * 383}
                for item in self.packet["items"]]
        bundle = encoder.bundle_for(self.packet, self.manifest, self.manifest_sha, "test-only", rows)
        self.assertEqual(bundle["model"]["dimension"], 384)
        self.assertNotIn("Comment réviser ?", json.dumps(bundle, ensure_ascii=False))
        for bad in ([0.0] * 384, [float("nan")] * 384, [1.0] * 383, [2.0] + [0.0] * 383):
            wrong = [{"id": row["id"], "vector": bad} for row in rows]
            with self.assertRaises(encoder.Invalid):
                encoder.bundle_for(self.packet, self.manifest, self.manifest_sha, "test-only", wrong)
        with self.assertRaises(encoder.Invalid):
            encoder.bundle_for(self.packet, self.manifest, self.manifest_sha, "test-only", rows[:-1])
        with self.assertRaises(encoder.Invalid):
            encoder.bundle_for(self.packet, self.manifest, self.manifest_sha, "test-only", rows[::-1])

    def test_verify_only_cli_never_runs_model(self):
        args = [str(SCRIPT), "--inputs", str(self.packet_path),
                "--model-dir", str(self.source), "--manifest", str(self.manifest_path),
                "--manifest-sha256", self.manifest_sha, "--verify-only"]
        with patch.object(sys, "argv", args), patch.object(encoder, "encode_local") as model:
            with redirect_stdout(io.StringIO()) as out, redirect_stderr(io.StringIO()):
                self.assertEqual(encoder.main(), 0)
            model.assert_not_called()
            self.assertFalse(json.loads(out.getvalue())["inferenceRun"])

    def test_offline_flags_override_preexisting_values(self):
        with patch.dict(os.environ, {"HF_HUB_OFFLINE": "0", "CUDA_VISIBLE_DEVICES": "0"}):
            encoder.set_offline_flags()
            self.assertEqual(os.environ["HF_HUB_OFFLINE"], "1")
            self.assertEqual(os.environ["CUDA_VISIBLE_DEVICES"], "")
            self.assertEqual(os.environ["HF_HUB_DISABLE_TELEMETRY"], "1")


if __name__ == "__main__":
    unittest.main()
