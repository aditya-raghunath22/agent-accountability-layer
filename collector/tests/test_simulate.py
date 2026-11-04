import hashlib
import os
import tempfile
import unittest

from aal_collector.simulate import simulate


def tree_hashes(root):
    out = {}
    for dirpath, _, files in os.walk(root):
        for name in files:
            path = os.path.join(dirpath, name)
            with open(path, "rb") as fh:
                out[os.path.relpath(path, root)] = hashlib.sha256(fh.read()).hexdigest()
    return out


class SimulateDeterminismTest(unittest.TestCase):
    def test_same_seed_identical_files(self):
        with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
            simulate(a, seed=42)
            simulate(b, seed=42)
            ha, hb = tree_hashes(a), tree_hashes(b)
            self.assertGreater(len(ha), 40)
            self.assertEqual(ha, hb)

    def test_different_seed_differs(self):
        with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
            simulate(a, seed=42)
            simulate(b, seed=7)
            ha, hb = tree_hashes(a), tree_hashes(b)
            self.assertNotEqual(ha["erp/cdhdr_cdpos.csv"], hb["erp/cdhdr_cdpos.csv"])

    def test_resimulate_into_same_dir_is_stable(self):
        with tempfile.TemporaryDirectory() as a:
            simulate(a, seed=42)
            first = tree_hashes(a)
            simulate(a, seed=42)
            self.assertEqual(first, tree_hashes(a))


if __name__ == "__main__":
    unittest.main()
