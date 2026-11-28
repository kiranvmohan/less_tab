CREATE TABLE IF NOT EXISTS doctors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  specialty VARCHAR(80) NOT NULL,
  available TINYINT(1) NOT NULL DEFAULT 1,
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.5,
  patients INT NOT NULL DEFAULT 0,
  fee INT NOT NULL DEFAULT 600
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('Super Admin','Doctor','Receptionist') NOT NULL,
  doctor_id INT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient VARCHAR(120) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  age INT NOT NULL,
  doctor_id INT NOT NULL,
  appt_date DATE NOT NULL,
  appt_time TIME NOT NULL,
  type VARCHAR(60) NOT NULL DEFAULT 'Consultation',
  notes TEXT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'normal',
  status ENUM('confirmed','waiting','in-progress','completed','cancelled') NOT NULL DEFAULT 'confirmed',
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- One active booking per doctor per slot: cancelled rows get NULL, and NULLs never clash in a UNIQUE index
  slot_key VARCHAR(40) GENERATED ALWAYS AS (IF(status = 'cancelled', NULL, CONCAT_WS('|', doctor_id, appt_date, appt_time))) STORED,
  UNIQUE KEY uq_appt_slot (slot_key),
  KEY idx_appt_date (appt_date),
  FOREIGN KEY (doctor_id) REFERENCES doctors(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT NULL,
  patient VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount INT NOT NULL,                       -- rupees
  status ENUM('pending','paid','cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT NOT NULL,
  amount INT NOT NULL,
  method VARCHAR(30) NOT NULL,
  provider VARCHAR(30) NOT NULL DEFAULT 'demo',
  provider_ref VARCHAR(60) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'success',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS demo_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  clinic VARCHAR(120) NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  email VARCHAR(160) NOT NULL,
  doctors VARCHAR(20) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
