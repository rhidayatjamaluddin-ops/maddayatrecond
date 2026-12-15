window.QuotationFinance = (() => {
const fee = 300000;
const rate = .023;
const insuranceMarkup = 45000;

// JPJ LKM, in cents. Rows contain upper cc, base cents and cents per extra cc.
const rates = {
  peninsula: {
    saloon: [[1000,2000,0],[1200,5500,0],[1400,7000,0],[1600,9000,0],[1800,20000,40],[2000,28000,50],[2500,38000,100],[3000,88000,250],[Infinity,213000,450]],
    nonSaloon: [[1000,2000,0],[1200,8500,0],[1400,10000,0],[1600,12000,0],[1800,30000,30],[2000,36000,40],[2500,44000,80],[3000,84000,160],[Infinity,164000,160]],
  },
  east: {
    saloon: [[1000,2000,0],[1200,4400,0],[1400,5600,0],[1600,7200,0],[1800,16000,32],[2000,22400,25],[2500,27400,50],[3000,52400,100],[Infinity,102400,135]],
    nonSaloon: [[1000,2000,0],[1200,4250,0],[1400,5000,0],[1600,6000,0],[1800,16500,17],[2000,19900,22],[2500,24300,44],[3000,46300,88],[Infinity,90300,120]],
  },
};
function annualRoadTax(cc, region, type) {
  if (!Number.isInteger(cc) || cc <= 0) return NaN;
  const bands = rates[region === 'east' || region === 'labuan' ? 'east' : 'peninsula'][type];
  const index = bands.findIndex(([limit]) => cc <= limit);
  const [, base, perCc] = bands[index];
  const cents = base + (cc - (bands[index - 1]?.[0] ?? 0)) * perCc;
  return cc > 1000 && (region === 'labuan' || region === 'langkawi') ? Math.round(cents / 2) : cents;
}

// Indicative benchmark scaled from RM4,500 for RM203,000 insured value.
const indicativePremium = body => Math.round(body * 4500 / 203000);
const insuranceCost = (premium, ncd) => {
  const net = premium - Math.round(premium * ncd / 100);
  return net + Math.round(net * .08) + 1000 + insuranceMarkup;
};
const monthly = (principal, years) => Math.round(principal * (1 + rate * years) / (years * 12));
function estimate(unit) {
  const body = unit.p * 100;
  const total = body + insuranceCost(indicativePremium(body), 55) +
    annualRoadTax(unit.cc, 'peninsula', unit.roadClass) + fee;
  return monthly(total - Math.round(total * .1), 9);
}
return {fee, rate, indicativePremium, insuranceCost, monthly, annualRoadTax, estimate};
})();
