import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { assets } from '../assets/assets';
import Button from '../components/ui/Button';
import IconInputField from '../components/ui/IconInputField';
import { FaUser, FaLock } from 'react-icons/fa6';
import { AuthService } from '../services/Login/authService';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!username || !password) {
      toast.error('Username dan password harus diisi');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await AuthService.login(username, password);
      
      if (response.status === 'success') {
        const userRole = response.data.user.role;
        const redirectUrl = AuthService.getRedirectUrl(userRole);
        navigate(redirectUrl);
      } else {
        toast.error(response.message || 'Login gagal');
      }
    } catch (error) {
      console.error('Login error:', error);
      
      // Handle different error scenarios
      if (error.response) {
        // Error dari server (4xx, 5xx)
        const { status, data } = error.response;
        
        // Cek berbagai format response error dari backend
        let errorMessage = 'Terjadi kesalahan server';
        
        if (data) {
          // Backend API Anda selalu return format: { status: "error", message: "...", data: null }
          if (data.status === 'error' && data.message) {
            errorMessage = data.message;
          }
          // Fallback jika ada format lain
          else if (data.message) {
            errorMessage = data.message;
          }
        }
        
        // Handle specific HTTP status codes
        if (status === 401) {
          errorMessage = errorMessage || 'Username atau password salah';
        } else if (status === 400) {
          errorMessage = errorMessage || 'Data yang dikirim tidak valid';
        } else if (status === 404) {
          errorMessage = 'Endpoint tidak ditemukan';
        } else if (status === 500) {
          errorMessage = 'Terjadi kesalahan pada server';
        }
        
        toast.error(errorMessage);
        
      } else if (error.request) {
        // Network error - tidak ada response dari server
        toast.error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      } else {
        // Other errors (request setup, dll)
        toast.error(error.message || 'Terjadi kesalahan yang tidak terduga');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="flex items-center justify-center min-h-screen p-4 bg-cover bg-center"
      style={{ backgroundImage: `url(${assets.bgschool})` }}
    >
      <div className="absolute inset-0 bg-slate-800/60 backdrop-blur-sm"></div>

      <div className="relative z-10 w-full max-w-md p-8 space-y-8 bg-white/90 backdrop-blur-lg rounded-2xl shadow-2xl">
        <div className="text-center">
          <img src={assets.logo} alt="Logo Sekolah" className="w-24 h-24 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-slate-800">Selamat Datang!</h1>
          <p className="text-slate-500 mt-2">Silakan masuk ke akun Anda</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <IconInputField
            icon={<FaUser className="text-slate-400" />}
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            required
          />

          <IconInputField
            icon={<FaLock className="text-slate-400" />}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
          />

          <Button 
            type="submit" 
            fullWidth 
            size="lg" 
            className="!text-base"
            disabled={isLoading}
          >
            {isLoading ? 'Memproses...' : 'Login'}
          </Button>
        </form>
            
        <p className="text-xs text-slate-500 text-center">
          © 2025 Sistem Monitoring Nilai Siswa - SDN 1 Langensari
        </p>
      </div>
    </div>
  );
}