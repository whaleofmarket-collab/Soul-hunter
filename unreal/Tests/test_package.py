import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import package_pc


class Packaging(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "Test Directory"
        uat = self.root / "Engine/Build/BatchFiles/RunUAT.bat"
        uat.parent.mkdir(parents=True)
        uat.touch()

    def test_incomplete(self):
        launcher = self.root / "Ember.exe"
        launcher.write_bytes(b"MZ")
        with self.assertRaises(ValueError):
            package_pc.check_archive(self.root)
        pak = self.root / "Ember/Content/Paks/Empty.pak"
        pak.parent.mkdir(parents=True)
        pak.touch()
        with self.assertRaises(ValueError):
            package_pc.check_archive(self.root)

    def test_failed_build(self):
        with patch("package_pc.subprocess.run", side_effect=subprocess.CalledProcessError(1,"verify")) as run:
            with self.assertRaises(subprocess.CalledProcessError):
                package_pc.build(self.root, self.root, "Development")
            self.assertEqual(run.call_count, 1)

    def test_archive(self):
        def simulate(args, check):
            self.assertTrue(check)
            if args[0]=="powershell.exe":
                return
            self.assertIn("-clientconfig=Shipping", args)
            self.assertIn("-cook", args)
            dest = Path(next(a.split("=",1)[1] for a in args if a.startswith("-archivedirectory=")))
            paks = dest / "Windows/Ember/Content/Paks"
            paks.mkdir(parents=True)
            (paks / "Ember.pak").write_bytes(b"fixture")
            (dest / "Windows/Ember.exe").write_bytes(b"MZ")
        with patch("package_pc.subprocess.run", side_effect=simulate):
            a,b = [package_pc.build(self.root,self.root,"Shipping") for _ in range(2)]
            self.assertNotEqual(a,b)
            self.assertTrue(a.exists() and b.exists())


if __name__ == "__main__":
    unittest.main()
