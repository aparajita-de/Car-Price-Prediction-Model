import pandas as pd
import numpy as np
import joblib
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from datetime import datetime
import warnings
import os
warnings.filterwarnings('ignore')

print("="*60)
print("🚗 CAR PRICE PREDICTION MODEL TRAINING")
print("="*60)

# Step 1: Load the data
print("\n📊 Step 1: Loading dataset...")
try:
    df = pd.read_csv('quikr_car.csv')
    print(f"   ✅ Loaded {len(df)} records")
except FileNotFoundError:
    print("   ❌ Error: quikr_car.csv not found!")
    print("   Please make sure the file is in this folder")
    exit()

# Step 2: Clean the data
print("\n🧹 Step 2: Cleaning data...")

# Remove rows with 'Ask For Price'
df = df[df['Price'] != 'Ask For Price']
print(f"   ✅ Removed 'Ask For Price' rows: {len(df)} records left")

# Clean Price column
df['Price'] = df['Price'].str.replace(',', '').astype(float)
print("   ✅ Cleaned Price column")

# Clean kms_driven column
def clean_kms(value):
    if pd.isna(value):
        return np.nan
    try:
        value = str(value)
        value = value.replace(' kms', '').replace(',', '')
        return float(value)
    except:
        return np.nan

df['kms_driven'] = df['kms_driven'].apply(clean_kms)
print("   ✅ Cleaned kms_driven column")

# Clean year column
df['year'] = pd.to_numeric(df['year'], errors='coerce')
print("   ✅ Cleaned year column")

# Clean fuel_type
df['fuel_type'] = df['fuel_type'].fillna('Unknown')
print("   ✅ Cleaned fuel_type column")

# Drop rows with missing critical data
initial_count = len(df)
df = df.dropna(subset=['Price', 'kms_driven', 'year'])
print(f"   ✅ Dropped missing values: {len(df)} records left (dropped {initial_count - len(df)})")

# Convert year to integer
df['year'] = df['year'].astype(int)

# Extract brand from name
df['brand'] = df['name'].apply(lambda x: str(x).split(' ')[0])
print("   ✅ Extracted brand names")

# Create features
current_year = datetime.now().year
df['car_age'] = current_year - df['year']
df['km_per_year'] = (df['kms_driven'] / df['car_age']).round(0)
df['km_per_year'] = df['km_per_year'].replace([np.inf, -np.inf], 0).fillna(0)

print(f"\n📊 Final dataset shape: {df.shape}")
print(f"📊 Columns: {list(df.columns)}")

# Step 3: Prepare features
print("\n🔧 Step 3: Preparing features...")

feature_cols = ['car_age', 'kms_driven', 'km_per_year', 'brand', 'fuel_type']
X = df[feature_cols].copy()
y = df['Price']

print(f"   ✅ Features: {feature_cols}")
print(f"   ✅ Target: Price")
print(f"   ✅ Training samples: {len(X)}")

# Step 4: Encode categorical variables
print("\n🔄 Step 4: Encoding categorical variables...")

# Brand encoding
brand_encoder = LabelEncoder()
X['brand_encoded'] = brand_encoder.fit_transform(X['brand'])
print(f"   ✅ Encoded {len(brand_encoder.classes_)} brands")

# Fuel type encoding
fuel_encoder = LabelEncoder()
X['fuel_encoded'] = fuel_encoder.fit_transform(X['fuel_type'])
print(f"   ✅ Encoded {len(fuel_encoder.classes_)} fuel types")

# Drop original categorical columns
X_final = X[['car_age', 'kms_driven', 'km_per_year', 'brand_encoded', 'fuel_encoded']]

print("\n📊 Feature statistics:")
print(X_final.describe())

# Step 5: Split the data
print("\n✂️ Step 5: Splitting data...")
X_train, X_test, y_train, y_test = train_test_split(
    X_final, y, test_size=0.2, random_state=42
)
print(f"   ✅ Training set: {len(X_train)} samples")
print(f"   ✅ Test set: {len(X_test)} samples")

# Step 6: Train the model
print("\n🤖 Step 6: Training Random Forest model...")
model = RandomForestRegressor(
    n_estimators=100,
    max_depth=10,
    min_samples_split=5,
    min_samples_leaf=2,
    random_state=42,
    n_jobs=-1
)

model.fit(X_train, y_train)
print("   ✅ Model training complete!")

# Step 7: Evaluate
print("\n📈 Step 7: Evaluating model...")
train_score = model.score(X_train, y_train)
test_score = model.score(X_test, y_test)

print(f"   ✅ Training R² score: {train_score:.4f}")
print(f"   ✅ Test R² score: {test_score:.4f}")

# Feature importance
importance = pd.DataFrame({
    'feature': ['car_age', 'kms_driven', 'km_per_year', 'brand', 'fuel_type'],
    'importance': model.feature_importances_
}).sort_values('importance', ascending=False)

print("\n📊 Feature Importance:")
for idx, row in importance.iterrows():
    print(f"   • {row['feature']}: {row['importance']:.3f}")

# Step 8: Save the model
print("\n💾 Step 8: Saving model...")

# Create models directory
os.makedirs('models', exist_ok=True)

# Save the model
model_path = 'models/best_car_price_model_Random_Forest.pkl'
joblib.dump(model, model_path)
print(f"   ✅ Model saved to '{model_path}'")

# Save the encoders
encoders = {
    'brand_encoder': brand_encoder,
    'fuel_encoder': fuel_encoder
}
joblib.dump(encoders, 'models/encoders.pkl')
print(f"   ✅ Encoders saved to 'models/encoders.pkl'")

# Step 9: Test prediction
print("\n🔮 Step 9: Testing sample prediction...")

# Sample: Maruti Suzuki, Petrol, 2018, 45000 km
sample_year = 2018
sample_car_age = current_year - sample_year
sample_kms = 45000
sample_km_per_year = sample_kms / sample_car_age

try:
    sample_data = pd.DataFrame({
        'car_age': [sample_car_age],
        'kms_driven': [sample_kms],
        'km_per_year': [sample_km_per_year],
        'brand_encoded': [brand_encoder.transform(['Maruti'])[0]],
        'fuel_encoded': [fuel_encoder.transform(['Petrol'])[0]]
    })
    
    sample_pred = model.predict(sample_data)[0]
    print(f"\n   📊 Sample Prediction:")
    print(f"      • Car: 2018 Maruti Petrol")
    print(f"      • Kilometers: 45,000 km")
    print(f"      • Car Age: {sample_car_age} years")
    print(f"      • Predicted Price: ₹{sample_pred:,.2f}")
except Exception as e:
    print(f"   ❌ Sample prediction error: {e}")

print("\n" + "="*60)
print("✅ TRAINING COMPLETE! 🎉")
print("="*60)
print("\n📌 Next steps:")
print("   1. Run the web app: python app.py")
print("   2. Open browser: http://127.0.0.1:5000")
print("   3. Start predicting car prices!")
print("="*60)