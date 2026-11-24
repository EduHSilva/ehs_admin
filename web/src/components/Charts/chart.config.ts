/* Lidos do tema (ver --chart-* em src/css/_theme.css); sem hex solto. */
export const chartColors = {
  default: {
    primary: 'var(--chart-companies)',
    info: 'var(--chart-users)',
    danger: 'var(--color-bad)',
  },
} as const

type ChartColor = keyof typeof chartColors.default

const randomChartData = (n: number): number[] => {
  const data: number[] = []

  for (let i = 0; i < n; i++) {
    data.push(Math.round(Math.random() * 200))
  }

  return data
}

const datasetObject = (color: ChartColor, points: number) => {
  return {
    fill: false,
    borderColor: chartColors.default[color],
    borderWidth: 2,
    borderDash: [],
    borderDashOffset: 0.0,
    pointBackgroundColor: chartColors.default[color],
    pointBorderColor: 'transparent',
    pointHoverBackgroundColor: chartColors.default[color],
    pointBorderWidth: 20,
    pointHoverRadius: 4,
    pointHoverBorderWidth: 15,
    pointRadius: 4,
    data: randomChartData(points),
    tension: 0.5,
    cubicInterpolationMode: 'default',
  }
}

export const sampleChartData = (points = 9) => {
  const labels: string[] = []

  for (let i = 1; i <= points; i++) {
    labels.push(`0${i}`)
  }

  return {
    labels,
    datasets: [
      datasetObject('primary', points),
      datasetObject('info', points),
      datasetObject('danger', points),
    ],
  }
}
