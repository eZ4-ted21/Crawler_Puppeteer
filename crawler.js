const puppeteer = require('puppeteer-extra')
const StealthPlugin = require('puppeteer-extra-plugin-stealth')
const { Parser } = require('json2csv');
const fs = require('fs');
const json2csvParser = new Parser();
const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/103.0.5060.134 Safari/537.36 Edg/103.0.1264.77";


var browserOptions = {
    args: [],
    headless: false,
    ignoreHTTPSErrors: true 
};

let baseDelayValue = 5000;

function sleep(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms)
    })
}

var debug = {
    debugFlag: false,
    log: function(message) {
        if (this.debugFlag) {
            console.log(message);
        }
    }
}

async function setBrowser() {
    puppeteer.use(StealthPlugin())
    debug.log("Opening chromium");
    var browser = await puppeteer.launch(browserOptions);
    return browser;
}

async function setPage(browser) {
    const page = await browser.newPage();
    await page.setUserAgent(userAgent)
    await page.setViewport({ width: 1200, height: 1200 });
    return page;
}

var Execute = async function (url) {
    return new Promise(async (resolve, reject) => {

        var results = [];
        var products = []
        var payload = {
            errorMessage: false,
            result: []
        };
        
        try {
            const browser = await setBrowser();
            const page = await setPage(browser);

            await page.goto(url, {
                timeout: 360000
            });
            
            var timeout_exceeded = setTimeout(async function(){
                await browser.close();
                console.log(JSON.stringify({'message': "5 minutes timeout exceeded before loading the page"}));
            }, 480000);
            
            var statusCode = 0;
            try {
                //wait loading of tags
                await sleep(baseDelayValue);
          
                // default value for next page 
                var paging = 1;
                
                var next_paging = true
                while (next_paging) {
                    debug.log("Evaluating available products page " + paging);
                    var products = await page.evaluate(({paging}) => {
                        var products = document.querySelectorAll("div.product-small.box") 
                        var results = [];

                        let index = paging === 2 ? 25 : ((paging - 1) * 24) + 1;

                        for (var i = 0; i < products.length; i++) {
                            var product = products[i];    
                            
                            product_url = product.querySelector("a.woocommerce-LoopProduct-link.woocommerce-loop-product__link")
                            if (product_url.getAttribute("href")) {
                                product_url = product_url.getAttribute("href")
                            } else {
                                product_url = "URL Not Found"
                            } 

                            price = product.querySelector("span.price") 
                            if(price) {
                                price = price.innerText;
                            }else{
                                price = "0.00"
                            }

                            product_name = product.querySelector("p.name.product-title.woocommerce-loop-product__title")
                            if (product_name) {
                                product_name = product_name.innerText
                            } else {
                                product_name = "Not Found"
                            }

                            var item = {
                                "product_name": product_name,
                                "rank": index,
                                "price": price,
                                "page": paging,
                                "product_url": product_url
                            }
                            results.push(item);
                            index += 1;
                        };

                        return results;
                          
                      }, {paging}); 
                      for (var j = 0; j < products.length; j++) {
                          var product = products[j];
                          results.push(product);
                      }
                      paging++
                      // pagination logic
                      var btn_nxtpage = await page.evaluate(async function() {
                          try {
                              let element = document.querySelector("a.next.page-number");
                              if(element) {
                                  if (element.getAttribute("href")) {
                                      val = element.getAttribute("href");
                                      return val;
                                  } else {
                                      return false;
                                  }
                              } 
                              return false;
                          } catch (e) {
                              return false;
                          }
                      });
                      next_paging = btn_nxtpage
                      if (next_paging) {
                        console.log('Next page : '+ next_paging);
                        await page.goto(next_paging, {
                            timeout: 360000
                        });
                      }
                      await sleep(baseDelayValue + 500);
                  } 
                debug.log(results.length);
            }
            catch (ex) {
                statusCode = -1;
                debug.log(ex);
                payload.errorMessage = ex.message;
            }
            clearTimeout(timeout_exceeded);
            await browser.close();
            if (statusCode == 0) {
                payload.result = results;
                resolve(payload);
            }
            else {
                payload.result = results;
                reject(payload);
            }
        }
        catch(ex) {
            payload.errorMessage = ex.message;
            payload.result = results;
            reject(payload);
        }
    });
};

module.exports = {
    Execute
};
  

// var url = 'https://urbangadgets.ph/category/aerial-photography/drone/?srsltid=AfmBOoq2ykFbvAeqBvZOAVZN9OA0nx_RoFbIeE_uoKCTS55CkxhBEHbf'

// Execute(url).then(payload => {
//   const csv = json2csvParser.parse(payload.result);
//   fs.writeFileSync('output.csv', csv, 'utf8');
//   console.log('CSV file saved as output.csv');
//   console.log(payload);
// });