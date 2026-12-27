"""Optional local adapter. Run in this directory."""
import os,json,urllib.request
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
class Handler(SimpleHTTPRequestHandler):
    def do_POST(self):
        url=os.getenv('DEMO_AGENT_URL','')
        if self.path!='/ask' or not url.startswith('https://') or self.headers.get('Origin')!='http://127.0.0.1:8765':
            self.send_response(204);self.end_headers();return
        try:
            payload=self.rfile.read(min(16384,max(0,int(self.headers['Content-Length']))))
            headers={'Content-Type':'application/json'}
            if os.getenv('DEMO_AGENT_KEY'):
                headers['Authorization']='Bearer '+os.environ['DEMO_AGENT_KEY']
            with urllib.request.urlopen(urllib.request.Request(url,payload,headers),timeout=10) as r:
                answer=json.load(r)['answer']
            self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers()
            self.wfile.write(json.dumps({'answer':answer}).encode())
        except Exception:
            self.send_error(502)
if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',8765),Handler).serve_forever()
