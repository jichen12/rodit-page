"""Local preview server that disables browser caching: python3 serve.py [PORT]"""
import sys, http.server, functools, os
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate'); super().end_headers()
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
os.chdir(os.path.dirname(os.path.abspath(__file__)))
print(f'serving {os.getcwd()} at http://localhost:{port} (no cache)')
http.server.ThreadingHTTPServer(('', port), H).serve_forever()
