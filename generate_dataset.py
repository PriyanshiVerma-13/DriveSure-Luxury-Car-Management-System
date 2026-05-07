import csv
import os
import random

DATA_DIR = "data"
DATA_FILE = "vehicle_scoring_dataset.csv"
RECORD_COUNT = 10000

BRANDS = [
    "Ferrari",
    "Lamborghini",
    "Porsche",
    "McLaren",
    "Aston Martin",
    "Bugatti",
    "Rolls Royce",
]

HEADERS = [
    "id",
    "brand",
    "model_year",
    "condition_score",
    "maintenance_score",
    "exterior_score",
    "interior_score",
    "market_value_usd",
]


def generate_dataset(data_dir: str = DATA_DIR, data_file: str = DATA_FILE, record_count: int = RECORD_COUNT) -> str:
    os.makedirs(data_dir, exist_ok=True)
    output_path = os.path.join(data_dir, data_file)

    with open(output_path, mode="w", newline="", encoding="utf-8") as csvfile:
        writer = csv.writer(csvfile)
        writer.writerow(HEADERS)

        for i in range(record_count):
            brand = random.choice(BRANDS)
            year = 2010 + random.randint(0, 14)
            condition_score = random.randint(50, 99)
            maintenance_score = random.randint(40, 99)
            exterior_score = random.randint(50, 99)
            interior_score = random.randint(50, 99)
            market_value_usd = (
                (condition_score + maintenance_score + exterior_score + interior_score)
                * (2025 - year + 5)
                * 500
            )

            writer.writerow([
                i,
                brand,
                year,
                condition_score,
                maintenance_score,
                exterior_score,
                interior_score,
                market_value_usd,
            ])

    return output_path


if __name__ == "__main__":
    path = generate_dataset()
    print(f"Generated ML dataset: {path}")
