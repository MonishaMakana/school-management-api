const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const db = require('./db');

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

app.post('/addSchool', (req, res) => {
    const { name, address, latitude, longitude } = req.body;

    if (
        !name ||
        !address ||
        latitude === undefined ||
        longitude === undefined
    ) {
        return res.status(400).json({
            message: 'All fields are required'
        });
    }

    if (
        typeof latitude !== 'number' ||
        typeof longitude !== 'number'
    ) {
        return res.status(400).json({
            message: 'Latitude and Longitude must be numbers'
        });
    }

    const sql =
        'INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)';

    db.query(
        sql,
        [name, address, latitude, longitude],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    message: 'Database error',
                    error: err
                });
            }

            res.status(201).json({
                message: 'School added successfully',
                schoolId: result.insertId
            });
        }
    );
});

app.get('/listSchools', (req, res) => {
    const userLat = parseFloat(req.query.latitude);
    const userLon = parseFloat(req.query.longitude);

    if (isNaN(userLat) || isNaN(userLon)) {
        return res.status(400).json({
            message: 'Valid latitude and longitude are required'
        });
    }

    const sql = 'SELECT * FROM schools';

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({
                message: 'Database error',
                error: err
            });
        }

        const schoolsWithDistance = results.map((school) => {
            const distance = calculateDistance(
                userLat,
                userLon,
                school.latitude,
                school.longitude
            );

            return {
                ...school,
                distance: distance.toFixed(2)
            };
        });

        schoolsWithDistance.sort(
            (a, b) => a.distance - b.distance
        );

        res.status(200).json(schoolsWithDistance);
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});