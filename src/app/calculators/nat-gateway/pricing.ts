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
} & ({ remainingGatewayHours: number | null } | { retireNat: boolean });

export function estimateNatCosts(scenario: Scenario) {
  const { dataGB, azCount, hoursMonth, s3Traffic, dynTraffic, otherEndpointTraffic } = scenario;
  // Two additions can leave roundoff at 100% when shares are fractional.
  const remainder = 100 - (s3Traffic + dynTraffic + otherEndpointTraffic);
  const remainingPct = Math.abs(remainder) <= 2 * Number.EPSILON * 100 ? 0 : remainder;
  const azHours = azCount * hoursMonth;
  const currentHourCost = NAT_PRICE_PER_HOUR * azHours;
  const currentDataCost = NAT_PRICE_PER_GB * dataGB;
  const currentMonthly = currentHourCost + currentDataCost;

  // Preserve explicit all-or-none scenarios. New estimates can model partial hours.
  const hours = 'remainingGatewayHours' in scenario
    ? scenario.remainingGatewayHours
    : typeof scenario.retireNat === 'boolean'
      ? scenario.retireNat && remainingPct === 0 ? 0 : azHours
      : null;
  const hoursError = hours === null ? null
    : !Number.isInteger(hours) || hours < 0 || hours > azHours
      ? `Enter a whole number from 0 to ${azHours}.`
      : hours === 0 && remainingPct > 0 && azHours > 0
        ? 'Keep at least one gateway-hour while traffic still uses NAT.'
        : null;
  const retainedNatHours = hours === null || hoursError ? null : hours * NAT_PRICE_PER_HOUR;
  const natRetired = retainedNatHours === 0 && remainingPct === 0;
  const retainedNatData = NAT_PRICE_PER_GB * dataGB * remainingPct / 100;
  const interfaceHours = otherEndpointTraffic > 0 ? INTERFACE_PRICE_PER_AZ_HOUR * azHours : 0;
  const interfaceData = INTERFACE_PRICE_PER_GB * dataGB * otherEndpointTraffic / 100;
  const optimizedMonthly = retainedNatHours === null ? null
    : retainedNatHours + retainedNatData + interfaceHours + interfaceData;
  const savings = optimizedMonthly === null ? null : currentMonthly - optimizedMonthly;

  return {
    remainingPct, natRetired, hoursError, currentHourCost, currentDataCost, currentMonthly,
    retainedNatHours, retainedNatData, interfaceHours, interfaceData, optimizedMonthly, savings,
    savingsPercent: savings === null || currentMonthly === 0 ? null : 100 * savings / currentMonthly,
  };
}
