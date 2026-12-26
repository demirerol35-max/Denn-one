"""Loopback-only test server: add the reviewed candidate policy to static responses.

Never use this server to deploy the app. It deliberately keeps the existing
HTML meta policy and source bytes intact, including service-worker assets.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent.parent


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8766)
    args = parser.parse_args()
    # Read the one canonical candidate definition, not an environment-provided
    # policy, shell command, or duplicated allowlist.
    policy = subprocess.check_output(
        ["node", "-e", "process.stdout.write(require('./scripts/csp-network-policy.cjs').candidateHeader())"],
        cwd=ROOT, text=True,
    )
    if not policy.startswith("connect-src ") or "\r" in policy or "\n" in policy:
        raise ValueError("Invalid candidate test policy")

    class CandidateHandler(SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header("Content-Security-Policy", policy)
            # Do not let an HTTP cache hide a failed offline or worker test.
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def log_message(self, _format, *args):
            # No request paths, query strings, or network payloads in logs.
            pass

    with ThreadingHTTPServer(("127.0.0.1", args.port),
                             partial(CandidateHandler, directory=ROOT)) as server:
        print(f"NOOR_CANDIDATE_PORT={server.server_port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
