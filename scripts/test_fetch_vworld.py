import unittest
import xml.etree.ElementTree as ET
from fetch_vworld import params_for,make_filter,validate_response,DataError
class WfsTest(unittest.TestCase):
 def test_uses_key_not_servicekey(self):
  p=params_for('example','capabilities','lt_c_adsigg_info');self.assertEqual(p['key'],'example');self.assertNotIn('serviceKey',p);self.assertEqual(p['request'],'GetCapabilities')
 def test_filter_escapes_values(self):
  xml=make_filter('sig_cd','41281<&');r=ET.fromstring(xml);self.assertEqual(list(list(r)[0])[1].text,'41281<&')
 def test_requires_explicit_filter(self):
  with self.assertRaises(DataError):params_for('example','features','lt_c_ademd_info')
 def test_features_parameters(self):
  p=params_for('example','features','lt_c_adsigg_info',field='sig_cd',value='41281');self.assertEqual(p['srsname'],'EPSG:5179');self.assertIn('filter',p)
 def test_ogc_exception_rejected(self):
  with self.assertRaises(DataError):validate_response(b'<ServiceExceptionReport><ServiceException>error</ServiceException></ServiceExceptionReport>','features')
 def test_capabilities(self):self.assertIsNone(validate_response(b'<WFS_Capabilities xmlns="http://www.opengis.net/wfs"/>','capabilities'))
 def test_limit_not_silently_accepted(self):
  with self.assertRaises(DataError):validate_response(b'<FeatureCollection><featureMember><x/></featureMember></FeatureCollection>','features',1)
 def test_empty_features(self):self.assertEqual(validate_response(b'<FeatureCollection/>','features'),0)
if __name__=='__main__':unittest.main()
