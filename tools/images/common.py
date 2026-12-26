"""Where the tree is, and what a downloaded file remembers. Same rule as tools/paths.mjs."""
import json, os, plistlib, subprocess

ENGINE = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
own = os.path.join(ENGINE, 'tree')
TREE = os.path.realpath(os.environ.get('TREE') or (own if os.path.lexists(own) else os.path.join(ENGINE, 'example')))
if not os.path.exists(os.path.join(TREE, 'database/tree.json')):
    raise SystemExit(f'No tree in {TREE}: database/tree.json is missing. If the folder moved, link it again.')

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
