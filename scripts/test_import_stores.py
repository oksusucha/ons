import unittest
from import_stores import normalize,literal,sql_for
class ImportTest(unittest.TestCase):
 def row(self):return {'상가업소번호':'1','상호명':"가게's",'경도':'126.91','위도':'37.65','행정동코드':'source','상권업종소분류명':'한식','도로명주소':'주소'}
 def test_unknown_mapping_rejected(self):
  with self.assertRaises(ValueError):normalize(self.row(),{})
 def test_id_stable_and_curated_fields_not_overwritten(self):
  row=self.row();a=normalize(row,{'source':'4128157600'});b=normalize(row,{'source':'4128157600'});self.assertEqual(a['id'],b['id']);sql=sql_for(a,row);self.assertIn('ON CONFLICT(id) DO NOTHING',sql);self.assertNotIn('chain_status',sql);self.assertIn("가게''s",sql)
 def test_invalid_coordinates(self):
  row=self.row();row['위도']='NaN'
  with self.assertRaises(ValueError):normalize(row,{'source':'4128157600'})
 def test_quote(self):self.assertEqual(literal("a'b"),"'a''b'")
if __name__=='__main__':unittest.main()
