import os
import unittest

from aal_collector.config import Config, ConfigError
from helpers import COLLECTOR_DIR, DEMO_CONFIG, demo_config_data


class ConfigTest(unittest.TestCase):
    def test_demo_config_paths_and_defaults(self):
        c = Config.load(DEMO_CONFIG, env={})
        self.assertEqual(c.base_dir, COLLECTOR_DIR)
        self.assertEqual(c.tenant_id, "nordwind")
        self.assertEqual(c.collector_id, "col-nordwind-fra-01")
        self.assertEqual(c.token, "aal_demo_nordwind_7f3c9a1e5b2d4f60")
        self.assertEqual(c.hash_salt, "nordwind-demo-salt-2026")
        self.assertEqual(c.spool_path, os.path.join(COLLECTOR_DIR, ".spool", "outbox.db"))
        self.assertEqual(c.control_plane["endpoint"], "http://localhost:3000")
        self.assertEqual(len(c.sources), 7)

    def test_env_overrides(self):
        env = {"AAL_COLLECTOR_TOKEN": "tok-env", "AAL_HASH_SALT": "salt-env", "AAL_CONTROL_PLANE_URL": "http://cp:8080/"}
        c = Config.load(DEMO_CONFIG, env=env)
        self.assertEqual(c.token, "tok-env")
        self.assertEqual(c.hash_salt, "salt-env")
        self.assertEqual(c.control_plane["endpoint"], "http://cp:8080")

    def test_fixed_guarantees_cannot_be_disabled(self):
        data = demo_config_data()
        data["redaction"]["drop_tool_arguments"] = False
        with self.assertRaises(ConfigError):
            Config(data, path=DEMO_CONFIG, env={})

    def test_batch_size_is_capped(self):
        data = demo_config_data()
        data["control_plane"]["batch_size"] = 5000
        self.assertEqual(Config(data, path=DEMO_CONFIG, env={}).control_plane["batch_size"], 500)


if __name__ == "__main__":
    unittest.main()
