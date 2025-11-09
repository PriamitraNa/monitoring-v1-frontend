import { useState, useEffect, useCallback, useRef } from "react";
import { AkunPenggunaService } from "../../../../services/Admin/akun-pengguna/AkunPenggunaService";
import toast from "react-hot-toast";

export function useAkunPengguna() {
  // Ref untuk mencegah multiple calls
  const isLoadingRef = useRef(false);

  // State untuk pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // State untuk search dan filter
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  
  // State untuk sorting
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");

  // State untuk data akun pengguna
  const [akunData, setAkunData] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 0,
    total_data: 0,
    per_page: 10,
    has_next: false,
    has_prev: false,
  });
  const [statistics, setStatistics] = useState({
    total_akun: 0,
    akun_aktif: 0,
    akun_tidak_aktif: 0,
    admin: 0,
    guru: 0,
    orangtua: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingStatistics, setIsLoadingStatistics] = useState(false);


  // Load statistics
  const loadStatistics = useCallback(async () => {
    setIsLoadingStatistics(true);
    try {
      const response = await AkunPenggunaService.getAll({
        page: 1,
        limit: 1, // Hanya butuh statistics, tidak butuh data
      });

      if (response.status === "success") {
        setStatistics(response.data.statistics);
      }
    } catch (error) {
      console.error("Error loading statistics:", error);
      toast.error("Gagal memuat statistik akun pengguna");
    } finally {
      setIsLoadingStatistics(false);
    }
  }, []);

  // Load data akun pengguna
  const loadAkunData = useCallback(async () => {
    // Prevent multiple calls
    if (isLoadingRef.current) {
      return;
    }

    isLoadingRef.current = true;
    setIsLoading(true);
    
    const params = {
      page: currentPage,
      limit: itemsPerPage,
      search: searchQuery,
      role: roleFilter,
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    
    try {
      const response = await AkunPenggunaService.getAll(params);

      if (response.status === "success") {
        setAkunData(response.data.users);
        setPagination(response.data.pagination);
        // Statistics tidak diupdate di sini, tetap menggunakan data keseluruhan
      } else {
        toast.error(response.message || "Gagal mengambil data akun pengguna");
        setAkunData([]);
        setPagination({
          current_page: 1,
          total_pages: 0,
          total_data: 0,
          per_page: 10,
          has_next: false,
          has_prev: false,
        });
        setStatistics({
          total_akun: 0,
          akun_aktif: 0,
          akun_tidak_aktif: 0,
          admin: 0,
          guru: 0,
          orangtua: 0,
        });
      }
    } catch (error) {
      console.error("Error loading akun data:", error);
      console.error("Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText,
      });
      
      if (error.response?.data?.message) {
        const errorMessage = error.response.data.message;
        if (errorMessage.includes("Token tidak valid") || errorMessage.includes("Token expired")) {
          toast.error("Sesi Anda telah berakhir. Silakan login kembali.");
        } else if (errorMessage.includes("Akses ditolak")) {
          toast.error("Anda tidak memiliki akses untuk melihat data akun pengguna.");
        } else {
          toast.error(errorMessage);
        }
      } else if (error.message) {
        toast.error(error.message);
      } else {
        toast.error("Gagal mengambil data akun pengguna");
      }
      
      setAkunData([]);
      setPagination({
        current_page: 1,
        total_pages: 0,
        total_data: 0,
        per_page: 10,
        has_next: false,
        has_prev: false,
      });
    } finally {
      setIsLoading(false);
      isLoadingRef.current = false;
    }
  }, [currentPage, itemsPerPage, searchQuery, roleFilter, sortBy, sortOrder]);

  // Load data saat component mount atau dependencies berubah
  useEffect(() => {
    loadAkunData();
  }, [loadAkunData]);

  // Load statistics saat component mount
  useEffect(() => {
    loadStatistics();
  }, [loadStatistics]);

  // Handler untuk search
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    setCurrentPage(1); // Reset ke halaman 1 saat search
  }, []);

  // Handler untuk role filter
  const handleRoleFilter = useCallback((role) => {
    if (role === roleFilter) return; // Guard clause
    
    setRoleFilter(role);
    setCurrentPage(1); // Reset ke halaman 1 saat filter berubah
  }, [roleFilter]);


  // Handler untuk items per page change
  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset ke halaman 1 saat items per page berubah
  }, []);

  // Handler untuk refresh data
  const handleRefresh = useCallback(() => {
    loadAkunData();
    loadStatistics();
  }, [loadAkunData, loadStatistics]);

  // Handler untuk sorting
  const handleSort = useCallback((field) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1); // Reset ke halaman 1 saat sorting berubah
  }, [sortBy]);

  // Handler untuk add akun
  const handleAddAkun = useCallback(async (akunData) => {
    try {
      const response = await AkunPenggunaService.createSingle(akunData);
      
      if (response.status === "success") {
        toast.success("Akun pengguna berhasil ditambahkan");
        loadAkunData();
        loadStatistics();
        return { success: true, data: response.data };
      } else {
        toast.error(response.message || "Gagal menambahkan akun pengguna");
        return { success: false, error: response.message };
      }
    } catch (error) {
      console.error("Error adding akun:", error);
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Gagal menambahkan akun pengguna");
      }
      return { success: false, error: error.message };
    }
  }, [loadAkunData, loadStatistics]);


  // Handler untuk delete akun
  const handleDeleteAkun = useCallback(async (id) => {
    try {
      const response = await AkunPenggunaService.delete(id);
      
      if (response.status === "success") {
        const deletedUserName = response.data?.deleted_user?.nama_lengkap || "Akun";
        toast.success(`${deletedUserName} berhasil dihapus`);
        loadAkunData();
        loadStatistics();
        return { success: true, data: response.data };
      } else {
        toast.error(response.message || "Gagal menghapus akun pengguna");
        return { success: false, error: response.message };
      }
    } catch (error) {
      console.error("Error deleting akun:", error);
      if (error.response?.data?.message) {
        const errorMessage = error.response.data.message;
        if (errorMessage.includes("User tidak ditemukan") || errorMessage.includes("Akun tidak ditemukan")) {
          toast.error("Akun tidak ditemukan");
        } else if (errorMessage.includes("User ID tidak valid") || errorMessage.includes("ID akun tidak valid")) {
          toast.error("ID akun tidak valid");
        } else if (errorMessage.includes("Tidak dapat menghapus akun Anda sendiri")) {
          toast.error("Tidak dapat menghapus akun Anda sendiri");
        } else if (errorMessage.includes("Terjadi kesalahan server")) {
          toast.error("Terjadi kesalahan server");
        } else if (errorMessage.includes("masih terhubung dengan data lain")) {
          toast.error("Tidak dapat menghapus akun karena masih terhubung dengan data lain");
        } else {
          toast.error(errorMessage);
        }
      } else {
        toast.error("Gagal menghapus akun pengguna");
      }
      return { success: false, error: error.message };
    }
  }, [loadAkunData, loadStatistics]);

  // Handler untuk reset password
  const handleResetPassword = useCallback(async (id) => {
    try {
      const response = await AkunPenggunaService.resetPassword(id);
      
      if (response.status === "success") {
        toast.success("Password berhasil direset ke default");
        loadAkunData();
        return { success: true, data: response.data };
      } else {
        toast.error(response.message || "Gagal mereset password");
        return { success: false, error: response.message };
      }
    } catch (error) {
      console.error("Error resetting password:", error);
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Gagal mereset password");
      }
      return { success: false, error: error.message };
    }
  }, [loadAkunData]);

  return {
    // Data state
    akunData,
    pagination,
    statistics,
    isLoading,
    isLoadingStatistics,

    // Search dan filter state
    searchQuery,
    roleFilter,

    // Sorting state
    sortBy,
    sortOrder,

    // Pagination state
    setCurrentPage,
    itemsPerPage,

    // Handlers
    handleSearch,
    handleRoleFilter,
    handleItemsPerPageChange,
    handleRefresh,
    handleSort,

    // Data loaders
    loadAkunData,
    loadStatistics,

    // CRUD handlers
    handleAddAkun,
    handleDeleteAkun,
    handleResetPassword,
  };
}
