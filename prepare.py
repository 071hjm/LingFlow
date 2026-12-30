"""Restore verified runtime assets for the public offline edition."""
from pathlib import Path
from zipfile import ZipFile
import hashlib, urllib.request, shutil, sys
root=Path(__file__).resolve().parent/'runtime'
def verify(p,digest):
    with p.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=digest:
            raise ValueError(f'Incorrect file: {p.name}')
def main(apk):
    verify(apk,'6182890b14cc6440d55b8585588c4c9a89606c34475c36730a1cc5d932fe23a0')
    root.mkdir(exist_ok=True)
    with ZipFile(apk) as z:
        for name in z.namelist():
            if not name.startswith(('assets/asr/','assets/details/','assets/words/','assets/speaker/','assets/opus-','assets/pairs.json')):continue
            target=(root/name).resolve()
            if not target.is_relative_to(root/'assets') or name.endswith('/'):continue
            target.parent.mkdir(parents=True,exist_ok=True)
            with z.open(name) as src, target.open('wb') as out:shutil.copyfileobj(src,out)
    aar=root/'tts.aar'
    if not aar.exists():
        url='https://github.com/k2-fsa/sherpa-onnx/releases/download/v1.12.20/sherpa-onnx-static-link-onnxruntime-1.12.20.aar'
        with urllib.request.urlopen(url,timeout=120) as src,aar.open('wb') as out:shutil.copyfileobj(src,out)
    verify(aar,'c8a88a8390ea699b24c49a31c56e8b2e3515c5cd5a2a49f8555a3b3fd68d253a')
if __name__=='__main__':main(Path(sys.argv[1]))
