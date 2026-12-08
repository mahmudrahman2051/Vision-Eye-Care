import { Link } from 'react-router-dom';
import { HiOutlineShoppingBag, HiOutlineHome } from 'react-icons/hi2';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-white flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full text-center space-y-5">
        <span className="inline-block text-6xl sm:text-7xl font-black tracking-tight text-black">
          404
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-black">
          Page Not Found
        </h1>
        <p className="text-sm text-neutral-500">
          Sorry, the page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            id="not-found-home"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-black hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest transition-colors"
          >
            <HiOutlineHome size={18} />
            Back Home
          </Link>
          <Link
            to="/shop"
            id="not-found-shop"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-white hover:bg-neutral-100 text-black border border-black text-xs font-bold uppercase tracking-widest transition-colors"
          >
            <HiOutlineShoppingBag size={18} />
            Shop Now
          </Link>
        </div>
      </div>
    </div>
  );
}
