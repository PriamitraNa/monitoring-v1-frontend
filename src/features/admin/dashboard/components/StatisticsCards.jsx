import Card from "../../../../components/ui/Card";
import { FaChalkboardTeacher } from "react-icons/fa";
import { PiStudentFill } from "react-icons/pi";
import { RiParentFill } from "react-icons/ri";

export default function StatisticsCards({ statistics, isLoading }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card
        icon={<FaChalkboardTeacher />}
        title="Total Guru"
        value={isLoading ? "..." : (statistics.total_guru?.toString() || "0")}
        label="Guru"
      />
      <Card
        icon={<PiStudentFill />}
        title="Total Siswa"
        value={isLoading ? "..." : (statistics.total_siswa?.toString() || "0")}
        label="Siswa"
      />
      <Card
        icon={<RiParentFill />}
        title="Total Orangtua"
        value={isLoading ? "..." : (statistics.total_ortu?.toString() || "0")}
        label="Orangtua"
      />
    </div>
  );
}
