import csv,io,json,tempfile,unittest,unicodedata,zipfile
from pathlib import Path
from prepare_local_data import prepare,resolve_input,PreparationError
FIELDS=['상가업소번호','상호명','경도','위도','행정동코드','상권업종대분류명','상권업종소분류명','도로명주소','층정보']
def csv_bytes(rows,encoding='utf-8-sig'):
 s=io.StringIO(newline='');w=csv.DictWriter(s,fieldnames=FIELDS);w.writeheader();w.writerows(rows);return s.getvalue().encode(encoding)
def row(id='1',**kw):return {'상가업소번호':id,'상호명':'테스트 식당','경도':'126.91','위도':'37.65','행정동코드':'source','상권업종대분류명':'음식','상권업종소분류명':'한식','도로명주소':'예시주소','층정보':'2',**kw}
class PrepareTest(unittest.TestCase):
 def test_csv_filters_duplicates_and_preserves_unknown(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d);(p/'input.csv').write_bytes(csv_bytes([row(),row(),row('2',행정동코드='outside'),row('3',경도='NaN'),row('4',상권업종대분류명='소매')]))
   report=prepare(p/'input.csv',{'source':'4128157600'},p/'out');self.assertEqual(report['counts']['acceptedRows'],1);self.assertEqual(report['counts']['duplicateRows'],1);self.assertEqual(report['counts']['invalidRows'],1)
   store=json.loads((p/'out/stores.snapshot.json').read_text())[0];self.assertEqual(store['chainStatus'],'unknown');self.assertFalse(store['demo']);self.assertEqual(store['floor'],'2')
 def test_cp949_zip_without_extracting(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)
   with zipfile.ZipFile(p/'input.zip','w') as z:z.writestr('../stores.csv',csv_bytes([row()],'cp949'))
   report=prepare(p/'input.zip',{'source':'4128157600'},p/'out');self.assertEqual(report['counts']['acceptedRows'],1);self.assertEqual(list(report['files'].values()),['cp949']);self.assertFalse((p/'stores.csv').exists())
 def test_nfd_path(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d);actual=p/unicodedata.normalize('NFD','상가정보');actual.mkdir();self.assertEqual(resolve_input(p/'상가정보'),actual)
 def test_zero_rows_keeps_previous_output(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d);(p/'input.csv').write_bytes(csv_bytes([row(행정동코드='other')]));(p/'out').mkdir();(p/'out/stores.sql').write_text('previous')
   with self.assertRaises(PreparationError):prepare(p/'input.csv',{'source':'4128157600'},p/'out')
   self.assertEqual((p/'out/stores.sql').read_text(),'previous')
 def test_conflicting_identity_is_not_silently_chosen(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d);(p/'input.csv').write_bytes(csv_bytes([row(),row(상호명='다른 식당')]))
   with self.assertRaises(PreparationError):prepare(p/'input.csv',{'source':'4128157600'},p/'out')
 def test_missing_schema(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d);(p/'input.csv').write_text('wrong\nvalue')
   with self.assertRaises(PreparationError):prepare(p/'input.csv',{'source':'4128157600'},p/'out')
if __name__=='__main__':unittest.main()
