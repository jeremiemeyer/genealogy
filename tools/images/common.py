"""Where the tree is, and what a downloaded file remembers. Same rule as tools/paths.mjs."""
import json, os, plistlib, subprocess

ENGINE = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
asked = os.environ.get('TREE')
TREE = os.path.realpath(asked or next((f for f in (os.path.join(ENGINE, 'tree'), os.path.join(ENGINE, 'example')) if os.path.exists(os.path.join(f, 'database/tree.json')))))

def read(name):
    """A file of the database. Missing: an empty list."""
    path = os.path.join(TREE, 'database', name + '.json')
    return json.load(open(path, encoding='utf-8')) if os.path.exists(path) else []

settings = read('tree')

def folder(key, default):
    """tree.json, folders: other names for the folders of this tree."""
    return settings.get('folders', {}).get(key, default)

def origin(path):
    """The addresses a file was downloaded from. Only macOS keeps them."""
    try:
        raw = subprocess.run(['xattr', '-px', 'com.apple.metadata:kMDItemWhereFroms', path], capture_output=True, text=True).stdout
    except FileNotFoundError:
        return []
    return plistlib.loads(bytes.fromhex(raw)) if raw.strip() else []
