import PieChartComponent from "../../../../components/charts/PieChartComponent";

export default function GenderChart({ data, isLoading }) {
  // Show loading state
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Jumlah Siswa Laki-laki dan Perempuan
        </h3>
        <div className="flex items-center justify-center h-[250px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-500 text-sm">Memuat data...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show empty state if no data
  const totalValue = data.reduce((sum, item) => sum + item.value, 0);
  if (totalValue === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Jumlah Siswa Laki-laki dan Perempuan
        </h3>
        <div className="flex items-center justify-center h-[250px]">
          <p className="text-gray-500 text-sm">Belum ada data siswa</p>
        </div>
      </div>
    );
  }

  return (
    <PieChartComponent
      data={data}
      width="100%"
      height="100%"
      showLegend={true}
      legendPosition="bottom"
      showCard={true}
      title="Jumlah Siswa Laki-laki dan Perempuan"
      chartHeight="250px"
    />
  );
}
