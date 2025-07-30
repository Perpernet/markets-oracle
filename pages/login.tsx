import dynamic from 'next/dynamic';
import { useEffect } from 'react';
import { useRouter } from 'next/router';

// Dynamically import components to avoid SSR issues
const LoginPage = dynamic(() => import('../components/pages/LoginPage'), {
  ssr: false,
});

const AuthContext = dynamic(() => import('../contexts/AuthContext').then(mod => ({ default: mod.useAuth })), {
  ssr: false,
});

export default function Login() {
  const router = useRouter();
  
  // Only run client-side logic
  useEffect(() => {
    // Client-side authentication check
    const checkAuth = async () => {
      try {
        const { useAuth } = await import('../contexts/AuthContext');
        const { isAuthenticated } = useAuth();
        if (isAuthenticated) {
          router.push('/');
        }
      } catch (error) {
        console.log('Auth check failed:', error);
      }
    };
    
    checkAuth();
  }, [router]);

  return <LoginPage />;
} 