import unittest
import urllib.parse
from fetch_fairdata import collect,parse_page,query_parameters,DataError
class FairdataTest(unittest.TestCase):
 def test_nested_items(self):self.assertEqual(parse_page({'response':{'header':{'resultCode':'00'},'body':{'items':{'item':[{'x':1}]},'totalCount':'1'}}}),([{'x':1}],1))
 def test_empty(self):self.assertEqual(parse_page({'body':{'items':'','totalCount':0}}),([],0))
 def test_literal_dollar_not_used(self):
  p=query_parameters('sample+key/==',2024,1,100);query=urllib.parse.urlencode(p);self.assertEqual(urllib.parse.parse_qs(query)['serviceKey'],['sample+key/==']);self.assertNotIn('$FAIRDATA',query)
 def test_pagination_uses_total_not_requested_size(self):
  records,pages=collect(lambda page,rows:{'body':{'items':[{'p':page}],'totalCount':2}});self.assertEqual(len(records),2);self.assertEqual(len(pages),2)
 def test_repeated_page_rejected(self):
  with self.assertRaises(DataError):collect(lambda page,rows:{'body':{'items':[{'x':1}],'totalCount':4}})
 def test_api_error_rejected(self):
  with self.assertRaises(DataError):parse_page({'response':{'header':{'resultCode':'30'},'body':{}}})
 def test_unknown_schema_rejected(self):
  with self.assertRaises(DataError):parse_page({'something':'else'})
if __name__=='__main__':unittest.main()
