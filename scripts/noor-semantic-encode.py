#!/usr/bin/env python3
"""Offline laboratory encoder. Never installed or called by the Noor app."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import stat
import sys
import tempfile
import time

# Two explicitly supported architectures, not arbitrary remote model code.
PRESETS = {
    "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2": ("Apache-2.0", "", 128),
    "intfloat/multilingual-e5-small": ("MIT", "query: ", 512),
}
DIMENSION = 384
FILES = {"config.json": 65536, "tokenizer.json": 32 * 1024**2,
         "model.safetensors": 768 * 1024**2}
HEX = re.compile(r"[a-f0-9]{64}")
REV = re.compile(r"(?:[a-f0-9]{40}|[a-f0-9]{64})")


class Invalid(ValueError):
    """Fixed diagnostic messages; never include question text."""


def exact(value, fields):
    return isinstance(value, dict) and set(value) == set(fields)


def strict_pairs(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise Invalid("Duplicate JSON field")
        result[key] = value
    return result


def reject_constant(_value):
    raise Invalid("Non-finite JSON value")


def json_bytes(data):
    return json.loads(data.decode("utf-8"), object_pairs_hook=strict_pairs,
                      parse_constant=reject_constant)


def bounded_bytes(path, limit):
    if not path.is_file() or path.is_symlink():
        raise Invalid("Expected an ordinary local file")
    with path.open("rb") as source:
        data = source.read(limit + 1)
    if len(data) > limit:
        raise Invalid("File exceeds size limit")
    return data


def digest(data):
    return hashlib.sha256(data).hexdigest()


def is_hash(value, pattern=HEX):
    return isinstance(value, str) and pattern.fullmatch(value) is not None


def load_packet(path):
    packet = json_bytes(bounded_bytes(path, 4 * 1024**2))
    if (not exact(packet, ("version", "items", "inputSha256")) or
            type(packet["version"]) is not int or packet["version"] != 1 or
            not is_hash(packet["inputSha256"]) or not isinstance(packet["items"], list) or
            not 1 <= len(packet["items"]) <= 5000):
        raise Invalid("Invalid input packet")
    items = []
    for index, row in enumerate(packet["items"], 1):
        if (not exact(row, ("id", "text")) or row["id"] != f"x{index:05d}" or
                not isinstance(row["text"], str) or not row["text"].strip() or
                len(row["text"].encode("utf-16-le")) // 2 > 160):
            raise Invalid("Invalid input item")
        items.append({"id": row["id"], "text": row["text"]})
    # Match the Node exporter: ordered fields, compact UTF-8 JSON.
    canonical = json.dumps({"version": 1, "items": items}, ensure_ascii=False,
                           separators=(",", ":"), allow_nan=False).encode("utf-8")
    if digest(canonical) != packet["inputSha256"]:
        raise Invalid("Input snapshot digest mismatch")
    return packet


def load_manifest(path, expected_sha):
    data = bounded_bytes(path, 65536)
    if not is_hash(expected_sha) or digest(data) != expected_sha:
        raise Invalid("Reviewed manifest digest mismatch")
    manifest = json_bytes(data)
    if (not exact(manifest, ("version", "modelId", "revision", "license", "files")) or
            type(manifest["version"]) is not int or manifest["version"] != 1 or
            not isinstance(manifest["modelId"], str) or manifest["modelId"] not in PRESETS or
            not is_hash(manifest["revision"], REV) or
            manifest["license"] != PRESETS[manifest["modelId"]][0] or
            not exact(manifest["files"], FILES) or
            not all(is_hash(value) for value in manifest["files"].values())):
        raise Invalid("Invalid model manifest")
    return manifest


def validate_config(path):
    config = json_bytes(bounded_bytes(path, FILES["config.json"]))
    expected = {"model_type": "bert", "architectures": ["BertModel"],
                "hidden_size": 384, "num_hidden_layers": 12,
                "num_attention_heads": 12, "intermediate_size": 1536,
                "vocab_size": 250037, "max_position_embeddings": 512,
                "type_vocab_size": 2}
    if (not isinstance(config, dict) or any(config.get(k) != v for k, v in expected.items()) or
            any(k in config for k in ("auto_map", "custom_pipelines", "quantization_config")) or
            config.get("is_decoder") or config.get("add_cross_attention")):
        raise Invalid("Unexpected model architecture")


def stage_verified(source, target, manifest):
    if not source.is_dir() or source.is_symlink():
        raise Invalid("Expected a local model directory")
    for name, limit in FILES.items():
        path = source / name
        if not path.is_file() or path.is_symlink():
            raise Invalid("Required model file missing or symbolic link")
        # No symlink following on platforms that offer it; use a private copy
        # and hash the exact bytes that the encoder will read.
        fd = os.open(path, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) |
                     getattr(os, "O_NONBLOCK", 0) | getattr(os, "O_BINARY", 0))
        h = hashlib.sha256()
        length = 0
        with os.fdopen(fd, "rb") as stream, (target / name).open("xb") as output:
            if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
                raise Invalid("Model file is not regular")
            while chunk := stream.read(1024**2):
                length += len(chunk)
                if length > limit:
                    raise Invalid("Model file exceeds size limit")
                h.update(chunk)
                output.write(chunk)
        if not length or h.hexdigest() != manifest["files"][name]:
            raise Invalid("Model file digest mismatch")
    validate_config(target / "config.json")


def batches(items, model_id, size):
    prefix = PRESETS[model_id][1]
    for start in range(0, len(items), size):
        rows = items[start:start + size]
        yield [row["id"] for row in rows], [prefix + row["text"] for row in rows]


def checked_vector(values):
    if (not isinstance(values, list) or len(values) != DIMENSION or
            any(type(value) not in (int, float) or not math.isfinite(value) for value in values)):
        raise Invalid("Invalid model output")
    norm = math.hypot(*values)
    if not math.isfinite(norm) or abs(norm - 1.0) > 1e-4:
        raise Invalid("Model output is not normalized")
    return values


def bundle_for(packet, manifest, manifest_sha, encoder, vectors):
    if len(vectors) != len(packet["items"]):
        raise Invalid("Incomplete model output")
    rows = []
    for item, row in zip(packet["items"], vectors):
        if not exact(row, ("id", "vector")) or row["id"] != item["id"]:
            raise Invalid("Model output ID mismatch")
        rows.append({"id": row["id"], "vector": checked_vector(row["vector"])})
    return {"version": 1, "inputSha256": packet["inputSha256"],
            "model": {"id": manifest["modelId"], "revision": manifest["revision"],
                      "artifactSha256": manifest_sha, "encoder": encoder,
                      "dimension": DIMENSION}, "vectors": rows}


def set_offline_flags():
    # Set before ML imports. This is not an OS-level network sandbox:
    # the operator must also disable network access for the real experiment.
    os.environ.update({"HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1",
                       "HF_HUB_DISABLE_TELEMETRY": "1", "DO_NOT_TRACK": "1",
                       "TOKENIZERS_PARALLELISM": "false", "CUDA_VISIBLE_DEVICES": "",
                       "TRANSFORMERS_VERBOSITY": "error"})


def encode_local(directory, packet, manifest, batch_size, threads):
    set_offline_flags()
    try:
        import torch
        import tokenizers
        import transformers
        from tokenizers import Tokenizer
        from transformers import BertModel
    except ImportError as error:
        raise Invalid("Optional reviewed CPU dependencies are not installed") from error
    started = time.monotonic()
    torch.set_num_threads(threads)
    tokenizer = Tokenizer.from_file(str(directory / "tokenizer.json"))
    pad_id = tokenizer.token_to_id("<pad>")
    if pad_id is None:
        raise Invalid("Tokenizer has no padding token")
    tokenizer.no_truncation()
    tokenizer.enable_padding(direction="right", pad_id=pad_id, pad_token="<pad>")
    model, loading = BertModel.from_pretrained(
        str(directory), local_files_only=True, use_safetensors=True,
        add_pooling_layer=False, output_loading_info=True)
    # Pooler weights and legacy position buffers are unused by masked mean pooling.
    allowed_unused = {"pooler.dense.weight", "pooler.dense.bias",
                      "embeddings.position_ids", "embeddings.token_type_ids"}
    if (loading.get("missing_keys") or loading.get("mismatched_keys") or
            loading.get("error_msgs") or set(loading.get("unexpected_keys", [])) - allowed_unused):
        raise Invalid("Model weights did not load cleanly")
    model = model.to(device="cpu", dtype=torch.float32).eval()
    load_seconds = time.monotonic() - started
    started = time.monotonic()
    rows = []
    max_tokens = PRESETS[manifest["modelId"]][2]
    with torch.inference_mode():
        for ids, texts in batches(packet["items"], manifest["modelId"], batch_size):
            encoded = tokenizer.encode_batch(texts, add_special_tokens=True)
            if (len(encoded) != len(ids) or any(not 1 <= len(row.ids) <= max_tokens or
                                               not any(row.attention_mask) for row in encoded)):
                raise Invalid("Token limit exceeded; no silent truncation")
            input_ids = torch.tensor([row.ids for row in encoded], dtype=torch.long, device="cpu")
            masks = torch.tensor([row.attention_mask for row in encoded], dtype=torch.long, device="cpu")
            types = torch.tensor([row.type_ids for row in encoded], dtype=torch.long, device="cpu")
            hidden = model(input_ids=input_ids, attention_mask=masks, token_type_ids=types).last_hidden_state
            mask = masks.unsqueeze(-1).bool()
            pooled = hidden.masked_fill(~mask, 0.0).sum(dim=1) / masks.sum(dim=1, keepdim=True)
            normalized = torch.nn.functional.normalize(pooled, p=2, dim=1).tolist()
            rows.extend({"id": item_id, "vector": vector} for item_id, vector in zip(ids, normalized, strict=True))
    seconds = time.monotonic() - started
    config_id = "cpu-fp32-mean-l2-" + ("query-" if PRESETS[manifest["modelId"]][1] else "")
    config_id += f"t{max_tokens}-b{batch_size}-n{threads}-pt{torch.__version__}-hf{transformers.__version__}-tok{tokenizers.__version__}"
    config_id = re.sub(r"[^a-zA-Z0-9._/-]", "-", config_id)
    if len(config_id) > 128:
        raise Invalid("Encoder version identifier too long")
    print(f"Noor encoder: {len(rows)} vectors; load {load_seconds:.2f}s; encode {seconds:.2f}s",
          file=sys.stderr)
    return config_id, rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inputs", type=Path, required=True)
    parser.add_argument("--model-dir", type=Path, required=True)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--manifest-sha256", required=True, help="Independently reviewed manifest digest")
    parser.add_argument("--batch-size", type=int, default=8, choices=range(1, 33), metavar="1..32")
    parser.add_argument("--threads", type=int, default=2, choices=range(1, 9), metavar="1..8")
    parser.add_argument("--verify-only", action="store_true", help="Check all hashes without loading ML libraries")
    args = parser.parse_args()
    try:
        packet = load_packet(args.inputs)
        manifest = load_manifest(args.manifest, args.manifest_sha256)
        with tempfile.TemporaryDirectory(prefix="noor-encoder-") as tmp:
            directory = Path(tmp)
            stage_verified(args.model_dir, directory, manifest)
            if args.verify_only:
                print(json.dumps({"verifiedFiles": sorted(FILES), "model": manifest["modelId"],
                                  "revision": manifest["revision"], "inferenceRun": False}))
                return 0
            encoder, vectors = encode_local(directory, packet, manifest, args.batch_size, args.threads)
            bundle = bundle_for(packet, manifest, args.manifest_sha256, encoder, vectors)
            print(json.dumps(bundle, separators=(",", ":"), allow_nan=False))
        return 0
    except Invalid as error:
        print(f"Noor encoder failed: {error}", file=sys.stderr)
    except Exception as error:
        # External library errors may contain supplied text or local paths.
        print(f"Noor encoder failed: {type(error).__name__}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
