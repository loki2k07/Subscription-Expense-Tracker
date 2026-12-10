
// ---------------- IMPORTS ----------------

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();

// ---------------- MIDDLEWARE ----------------

app.use(cors());
app.use(express.json());

// ---------------- SUPABASE CONNECTION ----------------

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
);

// ---------------- HOME ROUTE ----------------

app.get('/', (req, res) => {
    res.send('Subscription Expense Tracker Backend is Running!');
});

// ---------------- GET SUBSCRIPTIONS ----------------

app.get('/subscriptions', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('subscriptions')
            .select('*')
            .order('id', { ascending: true });

        if (error) {
            console.error('Fetch Error:', error.message);
            return res.status(500).json({
                error: error.message
            });
        }

        res.status(200).json(data);

    } catch (error) {
        console.error('Server Error:', error.message);

        res.status(500).json({
            error: 'Unable to fetch subscriptions'
        });
    }
});

// ---------------- ADD SUBSCRIPTION ----------------

app.post('/subscriptions', async (req, res) => {
    try {
        console.log('Received Data:', req.body);

        const {
            service,
            category,
            amount,
            frequency,
            date
        } = req.body;

        if (
            !service ||
            !category ||
            amount === undefined ||
            amount === null ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0 ||
            !frequency ||
            !date
        ) {
            return res.status(400).json({
                error: 'Please enter valid subscription details'
            });
        }

        const { data, error } = await supabase
            .from('subscriptions')
            .insert([{
                name: service,
                category: category,
                amount: Number(amount),
                billing_cycle: frequency,
                start_date: date
            }])
            .select()
            .single();

        if (error) {
            console.error('Supabase Insert Error:', error.message);

            return res.status(500).json({
                error: error.message
            });
        }

        console.log('Subscription Added:', data);

        res.status(201).json(data);

    } catch (error) {
        console.error('Add Error:', error.message);

        res.status(500).json({
            error: 'Unable to add subscription'
        });
    }
});

// ---------------- EDIT SUBSCRIPTION ----------------

app.put('/subscriptions/:id', async (req, res) => {
    try {
        const {
            service,
            category,
            amount,
            frequency,
            date
        } = req.body;

        if (
            !service ||
            !category ||
            amount === undefined ||
            amount === null ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0 ||
            !frequency ||
            !date
        ) {
            return res.status(400).json({
                error: 'Please enter valid subscription details'
            });
        }

        const { data, error } = await supabase
            .from('subscriptions')
            .update({
                name: service,
                category: category,
                amount: Number(amount),
                billing_cycle: frequency,
                start_date: date
            })
            .eq('id', req.params.id)
            .select()
            .single();

        if (error) {
            console.error('Update Error:', error.message);

            return res.status(500).json({
                error: error.message
            });
        }

        res.status(200).json(data);

    } catch (error) {
        console.error('Edit Error:', error.message);

        res.status(500).json({
            error: 'Unable to update subscription'
        });
    }
});

// ---------------- DELETE SUBSCRIPTION ----------------

app.delete('/subscriptions/:id', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('subscriptions')
            .delete()
            .eq('id', req.params.id)
            .select();

        if (error) {
            console.error('Delete Error:', error.message);

            return res.status(500).json({
                error: error.message
            });
        }

        if (!data || data.length === 0) {
            return res.status(404).json({
                error: 'Subscription not found'
            });
        }

        res.status(200).json({
            message: 'Subscription deleted successfully'
        });

    } catch (error) {
        console.error('Delete Error:', error.message);

        res.status(500).json({
            error: 'Unable to delete subscription'
        });
    }
});

// ---------------- START SERVER ----------------


// ---------------- START SERVER ----------------

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
