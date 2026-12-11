'use client';

import { useState } from 'react';
import CoverImage from '@/components/media/CoverImage';
import { safeImageUrl } from '@/lib/media';
import { coursePricing, formatPrice } from '@/lib/price';

interface CourseDetails {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  price: string;
  discount_price?: string;
  thumbnail: string;
  category_details?: {
    name: string;
  };
}

interface CartItemCardProps {
  item: {
    id: string;
    course: string;
    course_details: CourseDetails;
    price: string;
  };
  onRemove: (itemId: string) => Promise<void> | void;
}

export default function CartItemCard({ item, onRemove }: CartItemCardProps) {
  const [isRemoving, setIsRemoving] = useState(false);
  const course = item.course_details;

  // Prix facturé = item.price (calculé par courses-api) ; prix barré et % : même règle que la carte et la page du cours
  const pricing = coursePricing(course ?? {});
  const current = item.price ?? pricing.current;

 const handleRemoveClick = async () => {
    try {
      setIsRemoving(true);
      await onRemove(item.course);

      // Notifie le header (CartButton) de rafraîchir le compteur instantanément
      window.dispatchEvent(new Event('cartUpdate'));
    } catch (error) {
      console.error('Failed to remove item:', error);
    } finally {
      setIsRemoving(false);
    }
  };
  return (
    <div className={`flex items-center justify-between bg-white rounded-2xl p-5 sm:p-6 border border-neutral-200/80 shadow-xs transition-all hover:shadow-md ${isRemoving ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-neutral-100 overflow-hidden shrink-0 flex items-center justify-center">
          {/* Icône sous l'image : visible si la miniature manque ou ne se charge pas */}
          <svg className="w-8 h-8 text-neutral-400 stroke-[1.5]" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
          </svg>
          <CoverImage
            optimized
            src={safeImageUrl(course?.thumbnail)}
            alt={course?.title || 'Course'}
            className="object-cover"
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-400">
            {course?.category_details?.name || 'General'}
          </span>
          <h3 className="text-base sm:text-lg font-bold text-neutral-900 line-clamp-1">
            {course?.title || 'Course Title'}
          </h3>
          <p className="text-xs sm:text-sm text-neutral-500">
            {course?.subtitle || 'Learn at your own pace'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-6 shrink-0">
        <div className="flex flex-col items-end">
          <span className="text-lg font-bold text-neutral-900">{formatPrice(current, { free: true })}</span>
          {pricing.original && (
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <span className="text-neutral-400 line-through">{formatPrice(pricing.original)}</span>
              <span className="text-emerald-700">-{pricing.percentOff}%</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleRemoveClick}
          disabled={isRemoving}
          className="btn btn-ghost btn-icon btn-sm text-neutral-400 hover:bg-red-50 hover:text-red-500"
          aria-label="Remove item"
        >
          <svg className="w-5 h-5 stroke-current stroke-[2]" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
