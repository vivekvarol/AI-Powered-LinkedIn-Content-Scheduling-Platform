import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, Send, Globe } from 'lucide-react';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarView({ schedules, posts, onCancelSchedule, notify }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Map schedules to dates
  const getSchedulesForDay = (day) => {
    return schedules.filter((s) => {
      if (!s.scheduled_at) return false;
      const d = new Date(s.scheduled_at);
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
    });
  };

  return (
    <div className="calendar-container">
      {/* Calendar Navigation Header */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div className="calendar-header" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <CalendarIcon size={22} color="#c084fc" />
            <h2 style={{ fontSize: '1.25rem' }}>
              {monthNames[month]} {year}
            </h2>
            <span className="badge badge-scheduled" style={{ textTransform: 'none' }}>
              {schedules.length} Scheduled
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-secondary btn-sm" onClick={prevMonth}>
              <ChevronLeft size={16} /> Previous
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setCurrentDate(new Date())}>
              Today
            </button>
            <button className="btn btn-secondary btn-sm" onClick={nextMonth}>
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="card" style={{ padding: '16px' }}>
        {/* Days of Week Header */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '12px', textAlign: 'center', marginBottom: '12px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          {DAYS.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        {/* Month Day Cells */}
        <div className="calendar-grid">
          {/* Empty cells before 1st of month */}
          {Array.from({ length: firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} style={{ opacity: 0.3 }} className="calendar-day-cell"></div>
          ))}

          {/* Day Cells */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const daySchedules = getSchedulesForDay(day);
            const isToday =
              new Date().getDate() === day &&
              new Date().getMonth() === month &&
              new Date().getFullYear() === year;

            return (
              <div
                key={`day-${day}`}
                className="calendar-day-cell"
                style={{
                  border: isToday ? '1px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  background: isToday ? 'rgba(10, 102, 194, 0.05)' : 'var(--bg-surface)',
                }}
              >
                <div className="calendar-day-header">
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: 'var(--radius-full)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isToday ? 'var(--accent-primary)' : 'transparent',
                      color: isToday ? '#ffffff' : 'inherit',
                    }}
                  >
                    {day}
                  </span>
                  {daySchedules.length > 0 && (
                    <span style={{ fontSize: '0.7rem', color: '#c084fc', fontWeight: 600 }}>
                      {daySchedules.length} post{daySchedules.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                {/* Scheduled Posts in Cell */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto' }}>
                  {daySchedules.map((s) => (
                    <div
                      key={s.id}
                      className="calendar-post-badge"
                      title={s.post?.content}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                        <span style={{ fontSize: '0.7rem', color: '#c084fc', fontWeight: 600 }}>
                          {new Date(s.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <button
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.75rem' }}
                          title="Cancel schedule"
                          onClick={() => onCancelSchedule?.(s.post_id)}
                        >
                          ✕
                        </button>
                      </div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.post?.title || s.post?.content?.substring(0, 30)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
