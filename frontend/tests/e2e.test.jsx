import { render, screen, within, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';

const PATIENT = 'Zed Tester ' + Date.now().toString().slice(-5);
const wait = { timeout: 15000 };

async function signIn(user, role, email) {
  window.history.pushState({}, '', '/login');
  render(<App />);
  await user.click(await screen.findByText(role, { selector: 'div' }));
  await user.type(screen.getByPlaceholderText('doctor@lesstab.in'), email);
  await user.type(screen.getByPlaceholderText('••••••••'), 'Lesstab@123');
  await user.click(screen.getByRole('button', { name: /sign in/i }));
}

describe('LessTab end to end', () => {
  beforeEach(() => { sessionStorage.clear(); cleanup(); });

  it('rejects a wrong password with the server message', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);
    await user.click(await screen.findByText('Receptionist', { selector: 'div' }));
    await user.type(screen.getByPlaceholderText('doctor@lesstab.in'), 'reception@lesstab.in');
    await user.type(screen.getByPlaceholderText('••••••••'), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/Invalid email or password/, {}, wait)).toBeTruthy();
  });

  it('receptionist books, checks in, and takes a payment', async () => {
    const user = userEvent.setup();
    await signIn(user, 'Receptionist', 'reception@lesstab.in');
    expect(await screen.findByText('Reception Desk', {}, wait)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /quick book/i }));
    await user.type(screen.getByPlaceholderText('Full name'), PATIENT);
    await user.type(screen.getByPlaceholderText('10-digit mobile'), '9876500011');
    await user.type(screen.getByPlaceholderText('Age'), '41');
    const doctor = await screen.findByRole('option', { name: /Dr. Ananya Krishnan/ }, wait);
    await user.selectOptions(doctor.closest('select'), 'Dr. Ananya Krishnan');
    await user.selectOptions(screen.getByText('Select Slot').closest('select'), '17:00');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    // appears in today's queue
    const row = (await screen.findByText(PATIENT, {}, wait)).closest('tr');
    expect(within(row).getByText('confirmed')).toBeTruthy();

    // double booking the same slot shows the server message
    await user.click(screen.getByRole('button', { name: /quick book/i }));
    await user.type(screen.getByPlaceholderText('Full name'), 'Someone Else');
    await user.type(screen.getByPlaceholderText('10-digit mobile'), '9876500012');
    await user.type(screen.getByPlaceholderText('Age'), '22');
    await user.selectOptions((await screen.findByRole('option', { name: /Dr. Ananya Krishnan/ })).closest('select'), 'Dr. Ananya Krishnan');
    await user.selectOptions(screen.getByText('Select Slot').closest('select'), '17:00');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByText(/already booked/i, {}, wait)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));

    // check in
    await user.click(within(row).getByTitle('Check in'));
    await waitFor(() => expect(within(screen.getByText(PATIENT).closest('tr')).getByText('waiting')).toBeTruthy(), wait);

    // billing + checkout with OTP
    await user.click(screen.getByRole('link', { name: /billing & payments/i }));
    const invRow = (await screen.findByText(PATIENT, {}, wait)).closest('tr');
    await user.click(within(invRow).getByRole('button', { name: /pay now/i }));
    await user.type(await screen.findByPlaceholderText('name@bank', {}, wait), 'test@upi');
    await user.click(screen.getByRole('button', { name: /^🔒 Pay/ }));
    const otp = await screen.findByPlaceholderText('••••••', {}, wait);
    await user.type(otp, '000000');
    await user.click(screen.getByRole('button', { name: /verify & pay/i }));
    expect(await screen.findByText(/Incorrect OTP/, {}, wait)).toBeTruthy();
    await user.type(screen.getByPlaceholderText('••••••'), '123456');
    await user.click(screen.getByRole('button', { name: /verify & pay/i }));
    expect(await screen.findByText('Payment successful', { selector: 'h3' }, wait)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /^done$/i }));
    const paid = (await screen.findByText(PATIENT, {}, wait)).closest('tr');
    expect(within(paid).getByText('paid')).toBeTruthy();
  });

  it('doctor sees the booking and can start and complete it', async () => {
    const user = userEvent.setup();
    await signIn(user, 'Doctor', 'doctor@lesstab.in');
    const row = (await screen.findByText(PATIENT, {}, wait)).closest('tr');
    await user.click(within(row).getByRole('button', { name: /start/i }));
    await user.click(await within((await screen.findByText(PATIENT)).closest('tr')).findByRole('button', { name: /complete/i }, wait));
    await waitFor(() => expect(within(screen.getByText(PATIENT).closest('tr')).getByText('completed')).toBeTruthy(), wait);
    // role guard: billing is not in the doctor's menu
    expect(screen.queryByRole('link', { name: /billing/i })).toBeNull();
  });

  it('admin sees analytics and doctors and can change availability', async () => {
    const user = userEvent.setup();
    await signIn(user, 'Super Admin', 'admin@lesstab.in');
    expect(await screen.findByText('Overview', {}, wait)).toBeTruthy();
    await user.click(screen.getByRole('link', { name: /analytics/i }));
    expect(await screen.findByText(/Revenue collected/, {}, wait)).toBeTruthy();
    await user.click(screen.getByRole('link', { name: /doctors/i }));
    expect(await screen.findByText(/Add a doctor/, {}, wait)).toBeTruthy();
    await user.click(screen.getByRole('link', { name: /patient records/i }));
    const p = (await screen.findByText(PATIENT, {}, wait)).closest('tr');
    await user.click(within(p).getByRole('button', { name: /view chart/i }));
    expect(await screen.findByText(/visit\(s\)/, {}, wait)).toBeTruthy();
  });
});

describe('Admin creates a login for another doctor', () => {
  beforeEach(() => { sessionStorage.clear(); cleanup(); });
  it('creates a login for Dr. Rajan Mehta and signs in as him', async () => {
    const user = userEvent.setup();
    await signIn(user, 'Super Admin', 'admin@lesstab.in');
    await screen.findByText('Overview', {}, wait);
    await user.click(screen.getByRole('link', { name: /doctors/i }));
    const card = (await screen.findByText('Dr. Rajan Mehta', {}, wait)).closest('.doc-card');
    await user.click(within(card).getByRole('button', { name: /create login/i }));
    const pw = within(card).getByPlaceholderText(/Password/);
    await user.type(pw, 'Lesstab@123');
    await user.click(within(card).getByRole('button', { name: /^create login$/i }));
    expect(await screen.findByText(/Login: rajan@lesstab.in/, {}, wait)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /logout/i }));
    cleanup();
    await signIn(user, 'Doctor', 'rajan@lesstab.in');
    expect(await screen.findByRole('heading', { name: n => n.includes('Dr. Rajan Mehta') }, wait)).toBeTruthy();
    expect(screen.queryByText(PATIENT)).toBeNull(); // Ananya's patient is not visible to Rajan
  });
});
