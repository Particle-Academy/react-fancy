import { LineChart } from "./ChartLine";
import type { ChartAreaProps } from "./Chart.types";

export function ChartArea(props: ChartAreaProps) {
  return <LineChart {...props} chart="Chart.Area" fill fillOpacity={0.15} />;
}

ChartArea.displayName = "ChartArea";
