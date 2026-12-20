import unittest
from datetime import datetime, timezone
from unittest.mock import Mock

from collect import render


class Report(unittest.TestCase):
    def test_revisions_and_html(self):
        def snapshot(day, views):
            data = dict(stars=1, forks=2, contributors=3, paths=[["<script>", 1, 1]],
                        referrers=[], views=views, clones={})
            return datetime(2026, 12, day, tzinfo=timezone.utc), data
        db = Mock()
        db.execute.return_value.fetchall.return_value = [
            snapshot(20, {"2026-12-20": [10, 4]}),
            snapshot(21, {"2026-12-20": [12, 5], "2026-12-21": [2, 1]})]
        db.execute.return_value.__iter__ = Mock(return_value=iter([]))
        page = render(db)
        self.assertIn("<td>2026</td><td>14</td><td>2</td><td>—</td>", page)
        self.assertIn("&lt;script&gt;", page)
        self.assertNotIn("<script>", page)
