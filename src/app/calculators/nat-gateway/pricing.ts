// N. Virginia estimates: one NAT gateway and, when selected, one
// interface endpoint per Availability Zone. Gateway endpoints are free.
export const NAT_PRICE_PER_HOUR = 0.045;
export const NAT_PRICE_PER_GB = 0.045;
export const INTERFACE_PRICE_PER_AZ_HOUR = 0.01;
export const INTERFACE_PRICE_PER_GB = 0.01;

type Scenario = {
  dataGB: number;
  azCount: number;
  hoursMonth: number;
  s3Traffic: number;
  dynTraffic: number;
  otherEndpointTraffic: number;
  retireNat: boolean;
};

export function estimateNatCosts({
  dataGB, azCount, hoursMonth, s3Traffic, dynTraffic, otherEndpointTraffic, retireNat,
}: Scenario) {
  const remainingPct = 100 - s3Traffic - dynTraffic - otherEndpointTraffic;
  const azHours = azCount * hoursMonth;
  const currentHourCost = NAT_PRICE_PER_HOUR * azHours;
  const currentDataCost = NAT_PRICE_PER_GB * dataGB;
  const currentMonthly = currentHourCost + currentDataCost;

  const natRetired = retireNat && remainingPct === 0;
  const retainedNatHours = natRetired ? 0 : currentHourCost;
  const retainedNatData = NAT_PRICE_PER_GB * dataGB * remainingPct / 100;
  const interfaceHours = otherEndpointTraffic > 0 ? INTERFACE_PRICE_PER_AZ_HOUR * azHours : 0;
  const interfaceData = INTERFACE_PRICE_PER_GB * dataGB * otherEndpointTraffic / 100;
  const optimizedMonthly = retainedNatHours + retainedNatData + interfaceHours + interfaceData;
  const savings = currentMonthly - optimizedMonthly;

  return {
    remainingPct, natRetired, currentHourCost, currentDataCost, currentMonthly,
    retainedNatHours, retainedNatData, interfaceHours, interfaceData, optimizedMonthly, savings,
    savingsPercent: currentMonthly === 0 ? 0 : 100 * savings / currentMonthly,
  };
}
