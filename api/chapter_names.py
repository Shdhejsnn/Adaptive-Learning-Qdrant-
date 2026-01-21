"""
Chapter name mappings for NCERT - converts file codes to readable names
"""
CHAPTER_NAME_MAP = {
    # Science Class 6
    "fecu101": "Food: Where Does It Come From?",
    "fecu102": "Components of Food",
    "fecu103": "Fibre to Fabric",
    "fecu104": "Sorting Materials into Groups",
    "fecu105": "Separation of Substances",
    "fecu106": "Changes Around Us",
    "fecu107": "Getting to Know Plants",
    "fecu108": "Body Movements",
    "fecu109": "The Living Organisms and Their Surroundings",
    "fecu110": "Motion and Measurement of Distances",
    "fecu111": "Light, Shadows and Reflections",
    "fecu112": "Electricity and Circuits",
    "fecu1ps": "Fun with Magnets",
    "fecups": "Fun with Magnets",
    
    # Mathematics Class 6
    "fegp101": "Patterns in Mathematics",
    "fegp102": "Lines and Angles",
    "fegp103": "Number Play",
    "fegp104": "Data Handling",
    "fegp105": "Prime Time",
    "fegp106": "Perimeter and Area",
    "fegp107": "Fractions",
    "fegp108": "Playing with Constructions",
    "fegp109": "Symmetry",
    "fegp110": "The Other Side of Zero (Integers)",
}

def get_chapter_display_name(chapter_id: str) -> str:
    """Convert chapter ID to readable display name"""
    if not chapter_id:
        return "Unknown Chapter"
    
    chapter_id = str(chapter_id).strip()
    chapter_lower = chapter_id.lower()
    
    # First check the mapping
    if chapter_id in CHAPTER_NAME_MAP:
        return CHAPTER_NAME_MAP[chapter_id]
    if chapter_lower in CHAPTER_NAME_MAP:
        return CHAPTER_NAME_MAP[chapter_lower]
    
    # Handle NCERT file naming patterns
    # Science: fecu101, fecu102, etc.
    if chapter_lower.startswith("fecu1"):
        if chapter_lower.endswith("ps") or "ps" in chapter_lower:
            return "Fun with Magnets"
        # Extract number (01-12)
        try:
            num_str = chapter_lower.replace("fecu1", "").replace("ps", "")
            num = int(num_str) if num_str.isdigit() else 0
            science_chapters = {
                1: "Food: Where Does It Come From?",
                2: "Components of Food",
                3: "Fibre to Fabric",
                4: "Sorting Materials into Groups",
                5: "Separation of Substances",
                6: "Changes Around Us",
                7: "Getting to Know Plants",
                8: "Body Movements",
                9: "The Living Organisms and Their Surroundings",
                10: "Motion and Measurement of Distances",
                11: "Light, Shadows and Reflections",
                12: "Electricity and Circuits"
            }
            return science_chapters.get(num, f"Science Chapter {num}")
        except:
            pass
    
    # Mathematics: fegp101, fegp102, etc.
    elif chapter_lower.startswith("fegp1"):
        try:
            num_str = chapter_lower.replace("fegp1", "")
            num = int(num_str) if num_str.isdigit() else 0
            math_chapters = {
                1: "Knowing Our Numbers",
                2: "Whole Numbers",
                3: "Playing with Numbers",
                4: "Basic Geometrical Ideas",
                5: "Understanding Elementary Shapes",
                6: "Integers",
                7: "Fractions",
                8: "Decimals",
                9: "Data Handling",
                10: "Mensuration"
            }
            return math_chapters.get(num, f"Mathematics Chapter {num}")
        except:
            pass
    
    # Fallback: Clean up the chapter_id
    cleaned = chapter_id.replace("_", " ").replace("-", " ")
    # Remove common prefixes
    cleaned = cleaned.replace("fecu", "").replace("fegp", "").strip()
    if not cleaned:
        return "Unknown Chapter"
    
    # Capitalize words properly
    words = [word.capitalize() for word in cleaned.split() if word]
    return " ".join(words) if words else "Unknown Chapter"
