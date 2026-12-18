import sys
import re
from pathlib import Path

def split_bundle(bundle_path: str, output_root: str = "."):
    text = Path(bundle_path).read_text(encoding="utf-8")

    # Matches: @@@FILE: <path>@@@ ... @@@ENDFILE@@@
    pattern = re.compile(
        r"@@@FILE:\s*(.+?)@@@\n(.*?)\n@@@ENDFILE@@@",
        re.DOTALL
    )

    matches = pattern.findall(text)

    if not matches:
        print("No files found. Check that the bundle uses the @@@FILE@@@ / @@@ENDFILE@@@ markers correctly.")
        sys.exit(1)

    root = Path(output_root)
    created = []

    for raw_path, content in matches:
        rel_path = raw_path.strip()
        file_path = root / rel_path

        file_path.parent.mkdir(parents=True, exist_ok=True)
        file_path.write_text(content.strip("\n") + "\n", encoding="utf-8")
        created.append(str(file_path))

    print(f"Created {len(created)} files:")
    for f in created:
        print(f"  {f}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python split_bundle.py <bundle_file> [output_root]")
        sys.exit(1)

    bundle_file = sys.argv[1]
    output_dir = sys.argv[2] if len(sys.argv) > 2 else "."
    split_bundle(bundle_file, output_dir)