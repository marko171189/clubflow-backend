CREATE DATABASE IF NOT EXISTS clubflow;

USE clubflow;

CREATE TABLE clubs (
	id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    sport VARCHAR(100),
    address VARCHAR(150),
    phone VARCHAR(30),
    default_fee DECIMAL(8, 2) NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    CHECK (default_fee >= 0)
);


CREATE TABLE members (
	id INT PRIMARY KEY AUTO_INCREMENT,
    club_id INT NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    date_of_birth DATE NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(30),
    address VARCHAR(150),
    join_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    deleted_at DATETIME DEFAULT NULL,

    FOREIGN KEY (club_id) REFERENCES clubs(id)
);


CREATE TABLE membership_fees (
	id INT PRIMARY KEY AUTO_INCREMENT,
    member_id INT NOT NULL,
    year INT NOT NULL,
    month INT NOT NULL,
    amount DECIMAL(8,2) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (member_id) REFERENCES members(id),
    UNIQUE (member_id, year, month),
    CHECK (month BETWEEN 1 AND 12),
    CHECK (amount >= 0)
);


CREATE TABLE payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    membership_fee_id INT NOT NULL,
    amount DECIMAL(8,2) NOT NULL,
    payment_date DATE NOT NULL,

    FOREIGN KEY (membership_fee_id) REFERENCES membership_fees(id),
    CHECK (amount > 0)
);


CREATE TABLE trainings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    club_id INT NOT NULL,
    training_date DATE NOT NULL,

    FOREIGN KEY (club_id) REFERENCES clubs(id)
);


CREATE TABLE attendance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    training_id INT NOT NULL,
    member_id INT NOT NULL,

    FOREIGN KEY (training_id) REFERENCES trainings(id),
    FOREIGN KEY (member_id) REFERENCES members(id),
    UNIQUE (training_id, member_id)
);


CREATE TABLE measurements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    member_id INT NOT NULL,
    measurement_date DATE NOT NULL,
    height DECIMAL(5,2) NOT NULL,
    weight DECIMAL(5,2) NOT NULL,

    FOREIGN KEY (member_id) REFERENCES members(id),
    CHECK (height BETWEEN 120 AND 250),
    CHECK (weight BETWEEN 25 AND 250)
);
