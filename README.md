# LST-downscaling-Bogor Tengah

I was working on my final project in my undergraduate study about Urban Heat, because my project was about connecting Land Use with thermal data and their perception on people. I need to use bigger resolution and finer scale thermal data to backed-up my small AOI. 

The only free thermal imagery that I could use are from Landsat, which had the 30 m pixel grid. And there is Sentinel, which had more higher resolution with 10 m pixel grid, too bad they didn't capture thermal emission.

## here is the main result
![LST before and after downscaling](before_after.png)

## DATA
- Landsat 9 - LST, NDVI, NDBI, NDWI
- Sentinel-2 - NDVI, NDBI, NDWI

## Method
```mermaid
flowchart TD
    A["Landsat 8: LST (30 m product)"] --> C["Fit multiple linear regression at 30 m"]
    B["Sentinel-2: NDVI, NDBI, NDWI"] -->|aggregate to 30 m| C
    B -->|10 m indices| D["Apply equation at 10 m"]
    C --> D
    D --> E["Gaussian kernel smoothing"]
    E --> F["Downscaled 10 m LST estimate"]

    classDef input fill:#dbeafe,stroke:#2563eb,color:#111
    classDef process fill:#fef3c7,stroke:#d97706,color:#111
    classDef output fill:#dcfce7,stroke:#16a34a,color:#111

    class A,B input
    class C,D,E process
    class F output
```
## How to run
Open 'lst_downscaling.js' in the GEE Code Editor, set your area and dates, then Run.
