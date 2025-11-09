import { useState, useEffect, useCallback } from 'react';
import { DashboardService } from '../../../../services/Admin/dashboard/DashboardService';
import toast from 'react-hot-toast';

export const useDashboard = () => {
  // State untuk statistics summary
  const [statistics, setStatistics] = useState({
    total_guru: 0,
    total_siswa: 0,
    total_ortu: 0
  });

  // State untuk gender data (pie chart)
  const [genderData, setGenderData] = useState([]);

  // State untuk class data (bar chart)
  const [classData, setClassData] = useState([]);

  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingGender, setIsLoadingGender] = useState(true);
  const [isLoadingClass, setIsLoadingClass] = useState(true);

  /**
   * Fetch summary statistics
   */
  const loadSummary = useCallback(async () => {
    try {
      setIsLoadingStats(true);
      const response = await DashboardService.getSummary();
      
      if (response.status === 'success') {
        setStatistics({
          total_guru: response.data.total_guru || 0,
          total_siswa: response.data.total_siswa || 0,
          total_ortu: response.data.total_orangtua || 0
        });
      }
    } catch (error) {
      console.error('Error loading summary:', error);
      toast.error('Gagal memuat statistik ringkasan');
      // Keep default values on error
      setStatistics({
        total_guru: 0,
        total_siswa: 0,
        total_ortu: 0
      });
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  /**
   * Fetch gender distribution data
   */
  const loadGenderData = useCallback(async () => {
    try {
      setIsLoadingGender(true);
      const response = await DashboardService.getSiswaGender();
      
      if (response.status === 'success') {
        // Format data untuk pie chart
        const formattedData = [
          { name: "Laki-laki", value: response.data.laki_laki || 0 },
          { name: "Perempuan", value: response.data.perempuan || 0 }
        ];
        setGenderData(formattedData);
      }
    } catch (error) {
      console.error('Error loading gender data:', error);
      toast.error('Gagal memuat data gender siswa');
      // Set empty data on error
      setGenderData([
        { name: "Laki-laki", value: 0 },
        { name: "Perempuan", value: 0 }
      ]);
    } finally {
      setIsLoadingGender(false);
    }
  }, []);

  /**
   * Fetch siswa per kelas data
   */
  const loadClassData = useCallback(async () => {
    try {
      setIsLoadingClass(true);
      const response = await DashboardService.getSiswaPerKelas();
      
      if (response.status === 'success') {
        // Data already in correct format: [{ kelas, jumlah }]
        setClassData(response.data || []);
      }
    } catch (error) {
      console.error('Error loading class data:', error);
      toast.error('Gagal memuat data siswa per kelas');
      // Set empty array on error
      setClassData([]);
    } finally {
      setIsLoadingClass(false);
    }
  }, []);

  /**
   * Load all dashboard data
   */
  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Load all data in parallel for better performance
      await Promise.all([
        loadSummary(),
        loadGenderData(),
        loadClassData()
      ]);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [loadSummary, loadGenderData, loadClassData]);

  // Initial data load
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  return {
    // Data
    statistics,
    genderData,
    classData,
    
    // Loading states
    isLoading,
    isLoadingStats,
    isLoadingGender,
    isLoadingClass,
    
    // Refresh functions
    loadSummary,
    loadGenderData,
    loadClassData,
    loadDashboardData,
  };
};
