"""
Загрузка и предобработка датасета HMEQ (Home Equity).
HMEQ — открытый датасет SAS, 5960 записей, целевая переменная BAD (1 = дефолт).
"""
from io import StringIO
from typing import Tuple

import pandas as pd
import requests
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler


HMEQ_URL = "https://raw.githubusercontent.com/sassoftware/sas-viya-dmml-pipelines/master/data/hmeq.csv"

NUMERIC_FEATURES = [
    "LOAN", "MORTDUE", "VALUE", "YOJ", "DEROG",
    "DELINQ", "CLAGE", "NINQ", "CLNO", "DEBTINC",
]
CATEGORICAL_FEATURES = ["REASON", "JOB"]
TARGET = "BAD"


def load_hmeq(url: str = HMEQ_URL) -> pd.DataFrame:
    """Загружает датасет HMEQ из публичного источника."""
    response = requests.get(url, timeout=30)
    response.raise_for_status()
    df = pd.read_csv(StringIO(response.text))
    return df


def preprocess(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
    """
    Предобработка:
      - заполнение пропусков (медиана для числовых, мода для категориальных)
      - one-hot encoding для категориальных
      - стандартизация числовых
    Возвращает (X, y).
    """
    df = df.copy()
    y = df[TARGET].astype(int)
    X = df.drop(columns=[TARGET])

    # Заполнение пропусков
    num_imputer = SimpleImputer(strategy="median")
    X[NUMERIC_FEATURES] = num_imputer.fit_transform(X[NUMERIC_FEATURES])

    cat_imputer = SimpleImputer(strategy="most_frequent")
    X[CATEGORICAL_FEATURES] = cat_imputer.fit_transform(X[CATEGORICAL_FEATURES])

    # One-hot encoding
    X = pd.get_dummies(X, columns=CATEGORICAL_FEATURES, drop_first=True)

    # Стандартизация
    scaler = StandardScaler()
    X[NUMERIC_FEATURES] = scaler.fit_transform(X[NUMERIC_FEATURES])

    return X, y


def simulate_drift(df: pd.DataFrame, drift_strength: float = 0.5) -> pd.DataFrame:
    """
    Симуляция дрейфа данных: сдвиг распределений числовых признаков.
    Используется для проверки гипотезы 3 (детекция дрейфа).
    drift_strength = 0.0 — без дрейфа, 1.0 — сильный дрейф.
    Количество затронутых признаков растёт с drift_strength.
    """
    df = df.copy()
    # Всегда сдвигаем DEBTINC и LOAN
    df["DEBTINC"] = df["DEBTINC"] * (1 + drift_strength * 0.4) + drift_strength * 5
    df["LOAN"] = df["LOAN"] * (1 + drift_strength * 0.3)

    # При drift_strength >= 0.3 добавляем дрейф VALUE и MORTDUE
    if drift_strength >= 0.3:
        df["VALUE"] = df["VALUE"] * (1 + drift_strength * 0.25)
        df["MORTDUE"] = df["MORTDUE"] * (1 + drift_strength * 0.2) + drift_strength * 3000

    # При drift_strength >= 0.5 — CLAGE, YOJ, DEROG
    if drift_strength >= 0.5:
        df["CLAGE"] = df["CLAGE"] * (1 + drift_strength * 0.35)
        df["YOJ"] = df["YOJ"] + drift_strength * 3
        df["DEROG"] = df["DEROG"] + drift_strength * 0.5

    # При drift_strength >= 0.7 — DELINQ, NINQ, CLNO
    if drift_strength >= 0.7:
        df["DELINQ"] = df["DELINQ"] + drift_strength * 0.8
        df["NINQ"] = df["NINQ"] + drift_strength * 1.5
        df["CLNO"] = df["CLNO"] * (1 + drift_strength * 0.2)

    return df
