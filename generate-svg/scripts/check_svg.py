"""Check basic structure and local references in a standalone SVG."""
import argparse
import math
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET


def check(path):
    root = ET.parse(path).getroot()
    errors = []
    if root.tag != "{http://www.w3.org/2000/svg}svg":
        errors.append("Use an svg root in the SVG namespace.")
    try:
        box = [float(v) for v in re.split(r"[\s,]+", root.get("viewBox", "").strip())]
        if len(box) != 4 or not all(map(math.isfinite, box)) or min(box[2:]) <= 0:
            raise ValueError
    except ValueError:
        errors.append("Set a four-number viewBox with positive width and height.")

    ids = set()
    references = set()
    for node in root.iter():
        name = node.get("id")
        if name:
            if name in ids:
                errors.append(f"Duplicate id: {name}")
            ids.add(name)
        for key, value in node.attrib.items():
            if key.rsplit("}", 1)[-1] == "href" and value.startswith("#"):
                references.add(value[1:])
            if key in ("aria-labelledby", "aria-describedby"):
                references.update(value.split())
            references.update(re.findall(r"""url\(\s*['"]?#([^\s)'"]+)['"]?\s*\)""", value))
    errors.extend(f"Missing referenced id: {name}" for name in sorted(references - ids))
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path, nargs="+")
    failed = False
    for path in parser.parse_args().files:
        try:
            errors = check(path)
        except (ET.ParseError, OSError) as exc:
            errors = [str(exc)]
        print(f"{path}: " + (" | ".join(errors) if errors else "OK"))
        failed |= bool(errors)
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
