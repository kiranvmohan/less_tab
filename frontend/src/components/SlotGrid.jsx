
const SLOTS = ['08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','12:00','14:00','14:30','15:00','15:30','16:00','16:30','17:00'];

export default function SlotGrid({ selected, onSelect, loading, booked = [] }) {
  if (loading) return (
    <div className="slot-grid">
      {Array(12).fill(null).map((_,i) => <div key={i} className="skeleton" style={{height:42}}/>)}
    </div>
  );
  return (
    <div className="slot-grid">
      {SLOTS.map(slot => {
        const isBooked = booked.includes(slot);
        const isSelected = selected === slot;
        return (
          <div key={slot}
            className={`slot${isBooked?' slot-booked':isSelected?' slot-selected':' slot-available'}`}
            onClick={() => !isBooked && onSelect(isSelected ? null : slot)}>
            {slot}
            {isBooked && <div style={{fontSize:10,marginTop:2,opacity:.7}}>Booked</div>}
          </div>
        );
      })}
    </div>
  );
}
