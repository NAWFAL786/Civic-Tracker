# prepare_places.py: Converts GeoNames IN.txt + admin1CodesASCII.txt into places.csv
# so you can import every city, town, and village in India into Supabase `cities`.
import csv

# 1) Map GeoNames state codes (like IN.19) to state names
states = {}
with open("admin1CodesASCII.txt", encoding="utf-8") as f:
    for line in f:
        code, name, *_ = line.rstrip("\n").split("\t")
        if code.startswith("IN."):
            states[code] = name

# 2) Keep only populated places (feature class P): cities, towns, villages
rows = []
with open("IN.txt", encoding="utf-8") as f:
    for line in f:
        c = line.rstrip("\n").split("\t")
        if c[6] != "P":  # P = populated place
            continue
        state = states.get("IN." + c[10], "")
        rows.append([c[1], state, c[4], c[5], c[14] or 0])  # name, state, lat, lng, population

# 3) Write the CSV
with open("places.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["name", "state", "latitude", "longitude", "population"])
    w.writerows(rows)

print("Done:", len(rows), "places")
