from flask import Flask, render_template, request, jsonify
import pandas as pd
import numpy as np
import joblib
import os
from datetime import datetime
import warnings
warnings.filterwarnings('ignore')

app = Flask(__name__)

# Load the trained model
try:
    model = joblib.load('models/best_car_price_model_Random_Forest.pkl')
    print("✅ Model loaded successfully!")
except:
    print("⚠️ Model not found. Please train the model first.")
    model = None

# Load dataset for reference
try:
    df = pd.read_csv('quikr_car.csv')
    # Clean data for reference stats
    df = df[df['Price'] != 'Ask For Price']
    df['Price'] = df['Price'].str.replace(',', '').astype(float)
    df['brand'] = df['name'].apply(lambda x: str(x).split(' ')[0])
    df['year'] = pd.to_numeric(df['year'], errors='coerce')
    df = df.dropna(subset=['year', 'Price'])
    df['year'] = df['year'].astype(int)
    current_year = datetime.now().year
    df['car_age'] = current_year - df['year']
    print("✅ Reference data loaded!")
except Exception as e:
    print(f"⚠️ Error loading data: {e}")
    df = None

# Creator information
CREATOR = {
    'name': 'Aparajita De',
    'degree': 'B.Tech (AIML)',
    'year': 2024,
    'specialization': 'Machine Learning & AI',
    'message': 'Transforming Raw Data into Intelligent Decisions'
}

@app.route('/')
def index():
    """Render the main page"""
    brands = sorted(df['brand'].unique()) if df is not None else []
    return render_template('index.html', brands=brands, creator=CREATOR)

@app.route('/predict', methods=['POST'])
def predict():
    """Handle prediction requests"""
    try:
        data = request.json
        
        brand = data.get('brand')
        fuel = data.get('fuel')
        year = int(data.get('year'))
        kms = int(data.get('kilometers'))
        
        current_year = datetime.now().year
        car_age = current_year - year
        km_per_year = kms / car_age if car_age > 0 else 0
        
        input_data = pd.DataFrame({
            'car_age': [car_age],
            'kms_driven': [kms],
            'km_per_year': [km_per_year],
            'brand': [brand],
            'fuel_type': [fuel]
        })
        
        if model:
            predicted_price = float(model.predict(input_data)[0])
        else:
            base_price = 500000
            age_factor = max(0.3, 1 - (car_age * 0.1))
            mileage_factor = max(0.5, 1 - (kms / 200000))
            fuel_multiplier = {'Petrol': 1.0, 'Diesel': 1.15, 'CNG': 0.9, 'LPG': 0.85}
            predicted_price = base_price * fuel_multiplier.get(fuel, 1.0) * age_factor * mileage_factor
        
        std_error = predicted_price * 0.15
        lower_bound = max(0, predicted_price - (1.96 * std_error))
        upper_bound = predicted_price + (1.96 * std_error)
        
        similar_cars = 0
        market_position = "Unique Listing"
        
        if df is not None:
            similar = df[
                (df['brand'] == brand) &
                (df['car_age'].between(car_age-2, car_age+2))
            ]
            similar_cars = len(similar)
            
            if similar_cars > 0:
                avg_price = similar['Price'].mean()
                if predicted_price < avg_price * 0.9:
                    market_position = "💰 Excellent Deal"
                elif predicted_price > avg_price * 1.1:
                    market_position = "⭐ Premium Price"
                else:
                    market_position = "📊 Fair Market Price"
        
        def format_price(price):
            if price >= 10000000:
                return f"₹{price/10000000:.2f} Cr"
            elif price >= 100000:
                return f"₹{price/100000:.1f} L"
            else:
                return f"₹{price:,.0f}"
        
        response = {
            'success': True,
            'prediction': {
                'raw': predicted_price,
                'formatted': format_price(predicted_price),
                'lower': format_price(lower_bound),
                'upper': format_price(upper_bound),
                'range': f"{format_price(lower_bound)} - {format_price(upper_bound)}"
            },
            'vehicle': {
                'brand': brand,
                'year': year,
                'age': car_age,
                'fuel': fuel,
                'kilometers': f"{kms:,} km",
                'usage': f"{km_per_year:,.0f} km/year"
            },
            'market': {
                'position': market_position,
                'similar_cars': similar_cars,
                'confidence': 'High' if similar_cars > 10 else 'Medium' if similar_cars > 3 else 'Low'
            },
            'creator': CREATOR
        }
        
        return jsonify(response)
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/stats')
def stats():
    """Get market statistics"""
    if df is None:
        return jsonify({'success': False})
    
    brand_stats = df.groupby('brand')['Price'].agg(['mean', 'count']).round(0)
    brand_stats = brand_stats[brand_stats['count'] > 5].sort_values('mean', ascending=False).head(10)
    
    fuel_stats = df.groupby('fuel_type')['Price'].agg(['mean', 'count']).round(0)
    
    yearly_stats = df.groupby('year')['Price'].mean().round(0)
    yearly_stats = yearly_stats[yearly_stats.index >= 2010]
    
    return jsonify({
        'success': True,
        'brands': {
            'names': brand_stats.index.tolist(),
            'prices': brand_stats['mean'].tolist(),
            'counts': brand_stats['count'].tolist()
        },
        'fuels': {
            'names': fuel_stats.index.tolist(),
            'prices': fuel_stats['mean'].tolist()
        },
        'years': {
            'years': yearly_stats.index.tolist(),
            'prices': yearly_stats.tolist()
        },
        'creator': CREATOR
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)