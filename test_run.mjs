import { Execute } from './crawler.js';
import { Parser } from 'json2csv';
import fs from 'fs';
const json2csvParser = new Parser();

var url = 'https://urbangadgets.ph/category/aerial-photography/drone/?srsltid=AfmBOoq2ykFbvAeqBvZOAVZN9OA0nx_RoFbIeE_uoKCTS55CkxhBEHbf'
const result = await Execute(url);
const csv = json2csvParser.parse(result.result);
fs.writeFileSync('output.csv', csv, 'utf8');
console.log('CSV file saved as output.csv');
console.log(result);