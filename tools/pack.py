"""Build a repeatable local archive with the standalone edition and both video cuts."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

root = Path(__file__).resolve().parents[1]
destination = root / "release" / "把一生拼成岛-交付包.zip"
items = [root / "release" / "把一生拼成岛.html", *sorted((root / "media").glob("*")), root / "README.md"]
with ZipFile(destination, "w", compression=ZIP_DEFLATED) as out:
    for path in items:
        name = path.name if path.parent.name != "media" else "media/" + path.name
        info = ZipInfo(name, (2026, 12, 28, 0, 0, 0))
        info.compress_type = ZIP_DEFLATED
        out.writestr(info, path.read_bytes())
with ZipFile(destination, "r") as check:
    assert check.testzip() is None and len(check.namelist()) == 13
print(destination.name, destination.stat().st_size, "bytes")
