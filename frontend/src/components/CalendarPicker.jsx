import { useState } from 'react';
import Icon from './Icon';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const pad = n => String(n).padStart(2, '0');

export default function CalendarPicker({ selected, onSelect, marked = [] }) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Open on the month of the selected date (or the current month)
  const start = selected ? new Date(selected + 'T00:00:00') : now;
  const [currentMonth, setCurrentMonth] = useState(new Date(start.getFullYear(), start.getMonth(), 1));
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <button className="btn btn-ghost btn-sm" style={{ padding: '6px 10px' }} onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}><Icon name="chevronLeft" size={16} /></button>
        <span className="font-head font-bold" style={{ fontSize: 15 }}>{MONTHS[month]} {year}</span>
        <button className="btn btn-ghost btn-sm" style={{ padding: '6px 10px' }} onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}><Icon name="chevronRight" size={16} /></button>
      </div>
      <div className="cal-grid">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d} className="cal-day-header">{d}</div>)}
        {Array(firstDay).fill(null).map((_, i) => <div key={'e' + i} className="cal-day cal-empty" />)}
        {Array(daysInMonth).fill(null).map((_, i) => {
          const d = i + 1;
          const dateStr = `${year}-${pad(month + 1)}-${pad(d)}`;
          const date = new Date(year, month, d);
          const isToday = date.getTime() === todayStart.getTime();
          const isPast = date < todayStart;
          const isSelected = selected === dateStr;
          return (
            <div key={d}
              className={`cal-day${isToday ? ' cal-today' : ''}${isSelected ? ' cal-selected' : ''}${isPast ? ' cal-past' : ''}${marked.includes(dateStr) && !isSelected ? ' cal-has-appt' : ''}`}
              onClick={() => onSelect(dateStr)}>
              {d}
            </div>
          );
        })}
      </div>
    </div>
  );
}
