import requests
import json
import sys
import traceback

API_KEY = 'fc-c26d15c232884082b6097d6dd48737ea'
BASE_URL = 'https://api.firecrawl.dev/v1'

def make_api_call(endpoint, input_file, output_file):
    """Make an API call to Firecrawl"""
    
    url = f"{BASE_URL}/{endpoint}"
    print(f"Making API call to {url}")
    
    try:
        # Read the input JSON file
        with open(input_file, 'r') as f:
            data = json.load(f)
        
        print(f"Loaded JSON from {input_file}: {json.dumps(data, indent=2)}")
        
        # Set up the headers
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {API_KEY}'
        }
        
        print(f"Using headers: {headers}")
        
        # Make the API request
        print("Sending request...")
        response = requests.post(url, json=data, headers=headers)
        
        # Check if the request was successful
        print(f"Status Code: {response.status_code}")
        print(f"Response Headers: {response.headers}")
        print(f"Response Content: {response.text[:200]}...")
        
        # Save the response to the output file
        with open(output_file, 'w') as f:
            if response.headers.get('Content-Type', '').startswith('application/json'):
                # If JSON response, pretty print it
                try:
                    json_data = response.json()
                    json.dump(json_data, f, indent=2)
                except Exception as e:
                    print(f"Error parsing JSON: {e}")
                    f.write(response.text)
            else:
                # If not JSON, just write the text
                f.write(response.text)
        
        print(f"Response saved to {output_file}")
        
    except Exception as e:
        print(f"Error: {e}")
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    # Check for command-line arguments
    if len(sys.argv) != 4:
        print("Usage: python firecrawl-api.py <endpoint> <input-json-file> <output-json-file>")
        print("Example: python firecrawl-api.py scrape authenticated-dashboard.json dashboard-response.json")
        sys.exit(1)
    
    endpoint = sys.argv[1]
    input_file = sys.argv[2]
    output_file = sys.argv[3]
    
    print(f"Starting API call with: endpoint={endpoint}, input_file={input_file}, output_file={output_file}")
    make_api_call(endpoint, input_file, output_file) 