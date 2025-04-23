import Image from "next/image";
import Link from "next/link";
import { Navbar } from "../components/Navbar";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="flex min-h-screen flex-col items-center justify-center py-24">
        <div className="relative flex flex-col items-center">
          <h1 className="text-4xl font-bold text-primary mb-4">ملّی گلد</h1>
          <p className="text-xl text-dark-300 mb-8">سامانه قانونی و امن برای خرید و فروش طلا</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full px-4">
            {/* Feature 1 */}
            <div className="bg-success/10 p-6 rounded-3xl border-2 border-success/15">
              <h2 className="text-xl font-bold text-dark-500 mb-3">خرید آنلاین طلا</h2>
              <p className="text-dark-300">خرید آنلاین طلا با قیمت لحظه‌ای بدون نیاز به مراجعه حضوری</p>
            </div>
            
            {/* Feature 2 */}
            <div className="bg-success/10 p-6 rounded-3xl border-2 border-success/15">
              <h2 className="text-xl font-bold text-dark-500 mb-3">فروش آنلاین طلا</h2>
              <p className="text-dark-300">فروش آنلاین طلا با قیمت لحظه‌ای و دریافت وجه در کیف پول</p>
            </div>
            
            {/* Feature 3 */}
            <div className="bg-success/10 p-6 rounded-3xl border-2 border-success/15">
              <h2 className="text-xl font-bold text-dark-500 mb-3">پس‌انداز طلا</h2>
              <p className="text-dark-300">پس‌انداز طلا با خرید تدریجی و نگهداری در صندوق امانات بانکی</p>
            </div>
          </div>
          
          <div className="mt-10">
            <Link href="/account/login" className="bg-primary text-white px-8 py-3 rounded-xl text-lg font-bold hover:bg-primary/90 transition-all">
              ورود به حساب کاربری
            </Link>
          </div>
        </div>
      </main>
    </>
  );
} 