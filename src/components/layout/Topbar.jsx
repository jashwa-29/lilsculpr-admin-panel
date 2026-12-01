import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../common/Button';

export const Topbar = ({ title, onMenuClick }) => {
  const navigate = useNavigate();

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const handleAddStudent = () => {
    navigate('/students?addStudent=1');
  };

  return (
    <header className="shrink-0 bg-white border-b border-border px-4 sm:px-6 py-3 flex items-center justify-between flex-wrap gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            className="md:hidden p-2 -ml-1 rounded-lg text-gray-600 hover:bg-gray-100"
            aria-label="Open navigation menu"
          >
            ☰
          </button>
        )}
        <h2 className="font-nunito text-lg font-extrabold truncate">{title}</h2>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="bg-orange-50 text-primary-dark border border-orange-200 rounded-full px-3 py-1 text-xs font-bold">
          {today}
        </span>
        <Button variant="secondary" size="sm" onClick={handleAddStudent}>➕ Add Student</Button>
      </div>
    </header>
  );
};
