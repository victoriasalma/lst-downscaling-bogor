//Landsat 9Data
var dataset2 = ee.ImageCollection("LANDSAT/LC09/C02/T1_TOA")
                  .filterDate('2022-07-09', '2022-07-10')
                  .filterBounds(bogortengah)
                  .filterMetadata('CLOUD_COVER','less_than', 30);

var vizParams2 = {
  min: 0.0,
  max: 0.3,
  bands: ['B4', 'B3', 'B2'],
};
//Map.addLayer(dataset2, vizParams2);
print(dataset2);

var L9_image= dataset2.median(); // here we are taking the median at each pixel in the collection
//Map.addLayer(L9_image, vizParams2, "L9_image")

var image1 = ee.Image('LANDSAT/LC09/C02/T1_TOA/LC09_122064_20220709');
print(image1, 'image1');
//Map.addLayer(image1, vizParams2);
var image2 = ee.Image('LANDSAT/LC09/C02/T1_TOA/LC09_122065_20220709');
print(image2, 'image2');
//Map.addLayer(image2, vizParams2);

//Landsat 9 NDVI (30m spatial resolution)
  var ndvi = L9_image.normalizedDifference(['B5', 'B4']).rename('ndvi');
  var ndviParams = {min: -1, max: 1, palette: ['purple', 'pink', 'green']};
  var ndviclipped = ndvi.clip(bogortengah);
  // print(ndviclipped,'ndvi');
 //   Map.addLayer(ndviclipped, ndviParams, 'L9_ndvi', 0);
  
  
  //Landsat 9 NDWI (30m spatial resolution).
  var ndwi = L9_image.normalizedDifference(['B3', 'B5']).rename('ndwi');
  var ndwiParams = {min: -1, max: 1, palette: ['green', 'yellow', 'red', 'blue', 'navy']};
  var ndwiclipped = ndwi.clip(bogortengah);
  //print(ndwiclipped,'ndwi');
//    Map.addLayer(ndwiclipped, ndwiParams, 'L9_ndwi');
  
  //Landsat 9 NDBI (30m spatial resolution).
  var ndbi = L9_image.normalizedDifference(['B6', 'B5']).rename('ndbi');
  var ndbiParams = {min: -1, max: 1, palette: ['blue', 'yellow', 'red']};
  var ndbiclipped = ndbi.clip(bogortengah);
  //print(ndbiclipped,'ndbi');
   // Map.addLayer(ndbiclipped, ndbiParams, 'L9_ndbi');

var ndvi = image2.normalizedDifference(['B5', 
'B4']).rename('NDVI');
var ndviParams = {min: -1, max: 1, palette: ['blue', 'white', 
'green']};
print(ndvi,'ndvi');
//Map.addLayer(ndvi, ndviParams, 'ndvi');


//select thermal band 10(with brightness tempereature), no calculation 
var thermal= image2.select('B10').multiply(0.1);
var b10Params = {min: 18.768, max: 39.232, palette: ['blue', 
'white', 'green']};
//Map.addLayer(thermal, b10Params, 'thermal');

// find the min and max of NDVI
{
var min = ee.Number(ndvi.reduceRegion({
reducer: ee.Reducer.min(),

scale: 30,
maxPixels: 1e9
}).values().get(0));
print(min, 'min');

var max = ee.Number(ndvi.reduceRegion({
reducer: ee.Reducer.max(),

scale: 30,
maxPixels: 1e9
}).values().get(0));
print(max, 'max')
}

//fractional vegetation
{
var fv =(ndvi.subtract(min).divide(max.subtract(min))).pow(ee.Number(2)).rename('FV'); 
print(fv, 'fv');
//Map.addLayer(fv);
}

//Emissivity

var a= ee.Number(0.004);
var b= ee.Number(0.986);
var EM=fv.multiply(a).add(b).rename('EMM');
var imageVisParam3 = {min: 0.9865619146722164, max:0.989699971371314};
//Map.addLayer(EM, imageVisParam3,'EMM');

//LST in Celsius Degree bring -273.15
//NB: In Kelvin don't bring -273.15
var L9_LST = thermal.expression(
'(Tb/(1 + (0.00115* (Tb / 1.438))*log(Ep)))', {
 'Tb': thermal.select('B10'),
'Ep': EM.select('EMM')
}).rename('LST');

var L9_LST_30m = L9_LST.clip(bogortengah);
  
//min max LST
{
var min = ee.Number(L9_LST.reduceRegion({
reducer: ee.Reducer.min(),
geometry: bogortengah,

scale: 30,
maxPixels: 1e9
}).values().get(0));
print(min, 'minLST');

var max = ee.Number(L9_LST.reduceRegion({
reducer: ee.Reducer.max(),
geometry: bogortengah,
scale: 30,
maxPixels: 1e9
}).values().get(0));
print(max, 'maxLST')
}

Map.addLayer(L9_LST_30m, {min: 27.641506292718493, max:31.048592656132993, palette: [
'040274', '040281', '0502a3', '0502b8', '0502ce', '0502e6',
'0602ff', '235cb1', '307ef3', '269db1', '30c8e2', '32d3ef',
'3be285', '3ff38f', '86e26f', '3ae237', 'b5e22e', 'd6e21f',
'fff705', 'ffd611', 'ffb613', 'ff8b13', 'ff6e08', 'ff500d',
'ff0000', 'de0101', 'c21301', 'a71001', '911003'
 ]},'LST30m');
 
//Map.addLayer(bogortengah, {color: 'red'}, 'Batas Administrasi');

//Sentinel-2 Data
/**
 * Function to mask clouds using the Sentinel-2 QA band
 * @param {ee.Image} image Sentinel-2 image
 * @return {ee.Image} cloud masked Sentinel-2 image
 */
function maskS2clouds(image) {
  var qa = image.select('QA60');

  // Bits 10 and 11 are clouds and cirrus, respectively.
  var cloudBitMask = 1 << 10;
  var cirrusBitMask = 1 << 11;

  // Both flags should be set to zero, indicating clear conditions.
  var mask = qa.bitwiseAnd(cloudBitMask).eq(0)
      .and(qa.bitwiseAnd(cirrusBitMask).eq(0));

  return image.updateMask(mask).divide(10000);
}

{
var dataset = ee.ImageCollection('COPERNICUS/S2_SR')
                  .filterDate('2022-05-01', '2022-07-30')
                  .filterBounds(bogortengah)
                  // Pre-filter to get less cloudy granules.
                  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE',15))
                  .map(maskS2clouds);
}

var vizParams1 = {
  min: 0.0,
  max: 0.3,
  bands: ['B4', 'B3', 'B2'],
};

//Map.addLayer(dataset.mean(), vizParams1, 'RGB');
print(dataset);

var S2_image = dataset.median().clip(bogortengah); // here we are taking the median at each pixel in the collection
//Map.addLayer(S2_image, vizParams1, "S2_image")

//Sentinel 2 NDVI (10m spatial resolution).
  var S2_ndvi = S2_image.normalizedDifference(['B8', 'B4']).rename('S2_NDVI');
  var S2_ndviParams4 = {min: -1, max: 1, palette: ['purple', 'pink', 'green']};
  var S2_ndviclipped = S2_ndvi.clip(bogortengah);
  //print(S2_ndviclipped,'S2_ndvi');
 // Map.addLayer(S2_ndviclipped, S2_ndviParams4, 'S2_ndvi');
  
  //Sentinel 2 NDWI (10m spatial resolution).
  var S2_ndwi = S2_image.normalizedDifference(['B3', 'B11']).rename('S2_NDWI');
  var S2_ndwiParams4 = {min: -1, max: 1, palette: ['green', 'yellow', 'red', 'blue', 'navy']};
  var S2_ndwiclipped = S2_ndwi.clip(bogortengah);
  //print(S2_ndwiclipped,'S2_ndwi');
 // Map.addLayer(S2_ndwiclipped, S2_ndwiParams4, 'S2_ndwi');
  
  //Sentinel 2 NDBI (10m spatial resolution).
  var S2_ndbi = S2_image.normalizedDifference(['B11', 'B8']).rename('S2_NDBI');
  var S2_ndbiParams4 = {min: -1, max: 1, palette: ['blue', 'yellow', 'purple']};
  var S2_ndbiclipped = S2_ndbi.clip(bogortengah);
  //print(S2_ndbiclipped,'S2_ndbi');
//  Map.addLayer(S2_ndbiclipped, S2_ndbiParams4, 'S2_ndbi');

  // Regression Calculation 
  
  // preparing bands
  var bands = ee.Image(1).addBands(ndvi).addBands(ndbi).addBands(ndwi).addBands(L9_LST_30m).rename(["constant", "ndvi", "ndbi", "ndwi", "L9"]);
  
  // run the multiple regression analysis
  var imageRegression = bands.reduceRegion({
                        reducer: ee.Reducer.linearRegression({numX:4, numY:1}),
                        geometry: bogortengah,
                        scale: 30,
                        });
  
  // create images from coefficients
  print ("", "* Multiple linear regression model" ,"coefficients for Landsat 8 LST downscaling")
  var coefList2 = ee.Array(imageRegression.get("coefficients")).toList();
  var intercept2 = ee.Image(ee.Number(ee.List(coefList2.get(0)).get(0)));
  var intercept2_list = ee.List(coefList2.get(0)).get(0);
  var slopeNDVI2 = ee.Image(ee.Number(ee.List(coefList2.get(1)).get(0)));
  var slopeNDVI2_list =  ee.List(coefList2.get(1)).get(0);
  var slopeNDBI2 = ee.Image(ee.Number(ee.List(coefList2.get(2)).get(0)));
  var slopeNDBI2_list =  ee.List(coefList2.get(2)).get(0);
  var slopeNDWI2 = ee.Image(ee.Number(ee.List(coefList2.get(3)).get(0)));
  var slopeNDWI2_list =  ee.List(coefList2.get(3)).get(0);
  
  print(intercept2_list, "intercept", "",
        slopeNDVI2_list, "slope NDVI", "", 
        slopeNDBI2_list, "slope NDBI", "",
        slopeNDWI2_list, "slope NDWI");
  
  // calculate the final downscaled image
  var downscaled_LST_10m = ee.Image(intercept2).add(slopeNDVI2.multiply(S2_ndvi))
              .add(slopeNDBI2.multiply(S2_ndbi)).add(slopeNDWI2.multiply(S2_ndwi));
  
  // add to map
  Map.addLayer(downscaled_LST_10m, lstParams2, 'S2-LST 10m');
  
  // #######################################################################
  // L9-LST 30 m model calculation
  
  var L9_LST_MODEL = intercept2.add(slopeNDVI2.multiply(ndvi))
              .add(slopeNDBI2.multiply(ndbi))
              .add(slopeNDWI2.multiply(ndwi)).clip(bogortengah);
  
  var L9_RESIDUALS = L9_LST_30m.subtract(L9_LST_MODEL);
  
  var palette = ['040274', '040281', '0502a3', '0502b8', '0502ce', '0502e6',
                            '0602ff', '307ef3', '30c8e2', '32d3ef',
                            'fff705', 'ffd611', 'ffb613', 'ff8b13', 'ff6e08', 'ff500d',
                            'ff0000', 'de0101', 'c21301', 'a71001', '911003'];
  
//Map.addLayer(L9_LST_MODEL, {min: 21.157310795087767, max:41.58105080520278, //set LST min max
//             palette: palette}, 'L9_LST_MODEL');
  
  
  // ####################################################################### 
  // Gaussian convolution
  
  // Define a gaussian kernel
  var gaussian = ee.Kernel.gaussian({
    radius: 1.5, units: 'pixels'
  });
  
  // Smooth the image by convolving with the gaussian kernel.
  var L9_RESIDUALS_gaussian = L9_RESIDUALS.resample("bicubic").convolve(gaussian);
  
  var visParam_residuals = {
          min: -10,
          max: 9,
          palette: ['blue', 'yellow', 'red']
          };
  
  // Map.addLayer(L9_RESIDUALS, visParam_residuals, L9_RESIDUALS_original",false);
  // Map.addLayer(L9_RESIDUALS_gaussian, visParam_residuals, "L9_RESIDUALS_gaussian",false);
  
  // 
  // Calculate the final downscaled LSTs
  var downscaled_LST_10m2 = ee.Image(intercept2).add(slopeNDVI2.multiply(S2_ndvi))
                .add(slopeNDBI2.multiply(S2_ndbi)).add(slopeNDWI2.multiply(S2_ndwi));
  
  // Map.addLayer(downscaled_LST_10m2, lstParams2, 'S2-LST 10m (no residuals)');
  
  var S2_LST_10_w_Residuals = downscaled_LST_10m2.add(L9_RESIDUALS_gaussian)

  var min_legend = ee.Number(S2_LST_10_w_Residuals.reduceRegion({
          reducer: ee.Reducer.min(),
          scale: 10,
          maxPixels: 1e12,
          crs: 'EPSG:4326'
          }).values().get(0));

  var max_legend = ee.Number(S2_LST_10_w_Residuals.reduceRegion({
            reducer: ee.Reducer.max(),
            scale: 10,
            maxPixels: 1e12,
            crs: 'EPSG:4326'
            }).values().get(0));
  
print(max_legend, min_legend);  

  var lstParams2 = {min: min_legend.getInfo(), max:max_legend.getInfo(), 
                  palette: ['040274', '040281', '0502a3', '0502b8', '0502ce', '0502e6',
                            '0602ff', '307ef3', '30c8e2', '32d3ef',
                            'fff705', 'ffd611', 'ffb613', 'ff8b13', 'ff6e08', 'ff500d',
                            'ff0000', 'de0101', 'c21301', 'a71001', '911003']};
    Map.addLayer(S2_LST_10_w_Residuals,lstParams2,'LST10m');
    
 Export.image.toDrive({
  image: S2_LST_10_w_Residuals,
  description: 'LST_10m_new',
  folder: "LST_10m_new",
  scale: 10,
  region: bogortengah,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true
  }
});
