import test from 'node:test'
import assert from 'node:assert/strict'
import {listingDetails} from '../listing-details'
test('product detail units and editions stay separate',()=>{
 assert.equal(listingDetails('PNY RTX 5060TI 8 GB X3','GPU')['Capacity listed'],'8 GB')
 assert.equal(listingDetails('Ryzen 7 7800X 3D','CPU').Processor,'RYZEN 7 7800X3D')
 assert.equal(listingDetails('32GBx2 DDR5 6000MHz CL30','RAM')['Capacity listed'],'32GBX2')
 assert.equal(listingDetails('IPS FHD 144Hz','Monitor')['Refresh rate'],'144HZ')
 assert.deepEqual(listingDetails('1970005349T000 LGA1155 95W','Cooler'),{'Part number':'1970005349T000'})
 assert.deepEqual(listingDetails('Nexus Power Cord Original','Cables & Adapters'),{})
})